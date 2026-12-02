import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { EMBEDDING } from "@/lib/config";
import { db } from "@/lib/db/client";
import { contextualChunkText } from "@/lib/retrieval/chunk-text";
import { embedDocuments, toVectorLiteral } from "@/lib/retrieval/embeddings";
import type { TenantId } from "@/lib/tenants";
import { parseDocument, type ChunkDraft } from "./chunker";

export interface IngestSummary {
  files: number;
  chunks: number;
  embedded: number;
  unchanged: number;
  deletedChunks: number;
  deletedDocuments: number;
  embeddingTokens: number;
}

interface PreparedChunk extends ChunkDraft {
  index: number;
  hash: string;
  embeddingText: string;
}

interface PreparedDocument {
  sourcePath: string;
  title: string;
  version: string | null;
  updatedAt: string | null;
  chunks: PreparedChunk[];
}

/**
 * Hash of exactly what gets embedded, plus the model identity. If neither the
 * text nor the model changed, the stored embedding is still valid.
 */
export function chunkHash(embeddingText: string): string {
  return createHash("sha256")
    .update(`${EMBEDDING.model}:${EMBEDDING.dimensions}\n${embeddingText}`)
    .digest("hex");
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true });
  return entries
    .filter((entry) => entry.endsWith(".md"))
    .map((entry) => entry.split(path.sep).join("/"))
    .sort();
}

async function prepareDocument(root: string, sourcePath: string): Promise<PreparedDocument> {
  const markdown = await readFile(path.join(root, sourcePath), "utf8");
  const fallbackTitle = path.basename(sourcePath, ".md").replace(/[-_]/g, " ");
  const parsed = parseDocument(markdown, fallbackTitle);

  const seen = new Set<string>();
  const chunks: PreparedChunk[] = [];
  for (const draft of parsed.chunks) {
    const embeddingText = contextualChunkText(draft);
    const hash = chunkHash(embeddingText);
    if (seen.has(hash)) continue; // identical repeated passage: index once
    seen.add(hash);
    chunks.push({ ...draft, index: chunks.length, hash, embeddingText });
  }
  return { sourcePath, title: parsed.title, version: parsed.version, updatedAt: parsed.updatedAt, chunks };
}

/**
 * Idempotent ingestion of one tenant's markdown directory:
 *  1. chunk every file and hash each chunk;
 *  2. embed only chunks whose hash is not already stored (batched);
 *  3. per document, in one transaction: upsert metadata, delete stale chunks,
 *     re-number retained ones, insert new ones;
 *  4. delete documents whose files no longer exist (chunks cascade).
 */
export async function ingestDirectory(tenantId: TenantId, root: string): Promise<IngestSummary> {
  const sql = db();
  const files = await listMarkdownFiles(root);
  const docs = await Promise.all(files.map((file) => prepareDocument(root, file)));

  const existingRows = await sql<{ sourcePath: string; hash: string | null }[]>`
    SELECT d.source_path AS "sourcePath", c.content_hash AS hash
    FROM documents d
    LEFT JOIN chunks c ON c.document_id = d.id
    WHERE d.tenant_id = ${tenantId}`;
  const existing = new Map<string, Set<string>>();
  for (const row of existingRows) {
    const hashes = existing.get(row.sourcePath) ?? new Set<string>();
    if (row.hash) hashes.add(row.hash);
    existing.set(row.sourcePath, hashes);
  }

  const key = (sourcePath: string, hash: string) => `${sourcePath}\u0000${hash}`;
  const toEmbed = docs.flatMap((doc) =>
    doc.chunks
      .filter((chunk) => !existing.get(doc.sourcePath)?.has(chunk.hash))
      .map((chunk) => ({ key: key(doc.sourcePath, chunk.hash), text: chunk.embeddingText })),
  );
  const { embeddings, tokens } = await embedDocuments(toEmbed.map((item) => item.text));
  const embeddingByKey = new Map(toEmbed.map((item, i) => [item.key, embeddings[i]]));

  let deletedChunks = 0;
  for (const doc of docs) {
    const hashes = doc.chunks.map((c) => c.hash);
    const indexes = doc.chunks.map((c) => c.index);
    const fresh = doc.chunks.flatMap((chunk) => {
      const embedding = embeddingByKey.get(key(doc.sourcePath, chunk.hash));
      return embedding ? [{ chunk, embedding }] : [];
    });

    await sql.begin(async (tx) => {
      const [document] = await tx<{ id: string }[]>`
        INSERT INTO documents (tenant_id, source_path, title, version, updated_at)
        VALUES (${tenantId}, ${doc.sourcePath}, ${doc.title}, ${doc.version}, ${doc.updatedAt})
        ON CONFLICT (tenant_id, source_path) DO UPDATE
          SET title = EXCLUDED.title, version = EXCLUDED.version,
              updated_at = EXCLUDED.updated_at, ingested_at = now()
        RETURNING id`;
      if (!document) throw new Error(`Upsert returned no row for ${doc.sourcePath}`);

      const removed = await tx`
        DELETE FROM chunks
        WHERE document_id = ${document.id} AND content_hash <> ALL(${hashes}::text[])`;
      deletedChunks += removed.count;

      await tx`
        UPDATE chunks c SET chunk_index = u.idx
        FROM unnest(${hashes}::text[], ${indexes}::int[]) AS u(hash, idx)
        WHERE c.document_id = ${document.id} AND c.content_hash = u.hash AND c.chunk_index <> u.idx`;

      if (fresh.length > 0) {
        const rows = fresh.map(({ chunk, embedding }) => ({
          document_id: document.id,
          tenant_id: tenantId,
          chunk_index: chunk.index,
          heading_path: chunk.headingPath,
          content: chunk.content,
          token_count: chunk.tokenCount,
          content_hash: chunk.hash,
          embedding: toVectorLiteral(embedding),
        }));
        await tx`INSERT INTO chunks ${tx(rows)}`;
      }
    });
  }

  const sourcePaths = docs.map((d) => d.sourcePath);
  const removedDocs = await sql`
    DELETE FROM documents
    WHERE tenant_id = ${tenantId} AND source_path <> ALL(${sourcePaths}::text[])`;

  const totalChunks = docs.reduce((sum, d) => sum + d.chunks.length, 0);
  return {
    files: docs.length,
    chunks: totalChunks,
    embedded: toEmbed.length,
    unchanged: totalChunks - toEmbed.length,
    deletedChunks,
    deletedDocuments: removedDocs.count,
    embeddingTokens: tokens,
  };
}
