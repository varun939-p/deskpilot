import { db } from "@/lib/db/client";
import type { TenantId } from "@/lib/tenants";
import { toVectorLiteral } from "./embeddings";
import type { ChunkRecord } from "./types";

export interface VectorHit extends ChunkRecord {
  similarity: number;
}

export interface KeywordHit extends ChunkRecord {
  rank: number;
}

/**
 * Cosine nearest neighbours within one tenant. The ANN step runs on `chunks`
 * alone (so the planner can use the HNSW index); metadata is joined after.
 */
export async function vectorSearch(
  embedding: readonly number[],
  tenantId: TenantId,
  limit: number,
): Promise<VectorHit[]> {
  const vector = toVectorLiteral(embedding);
  return db()<VectorHit[]>`
    WITH nearest AS (
      SELECT id, embedding <=> ${vector}::vector AS distance
      FROM chunks
      WHERE tenant_id = ${tenantId}
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${limit}
    )
    SELECT c.id, c.tenant_id AS "tenantId", d.title, d.source_path AS "sourcePath",
           d.version, d.updated_at::text AS "updatedAt", c.heading_path AS "headingPath",
           c.content, 1 - n.distance AS similarity
    FROM nearest n
    JOIN chunks c ON c.id = n.id
    JOIN documents d ON d.id = c.document_id
    ORDER BY n.distance, c.id`;
}

/**
 * websearch_to_tsquery ANDs every term, so a conversational question like
 * "how long do refunds take" matches almost nothing. We keep its parsing
 * (stemming, stop words, quoted phrases) but relax top-level AND to OR and
 * let ts_rank_cd reward chunks that cover more terms. Leading "-" (negation)
 * is stripped from user input, since OR-ing a negation would match everything.
 */
export async function keywordSearch(
  query: string,
  tenantId: TenantId,
  limit: number,
): Promise<KeywordHit[]> {
  const sanitized = query.replace(/(^|\s)-+(?=\S)/g, "$1");
  return db()<KeywordHit[]>`
    WITH q AS (
      SELECT to_tsquery(
        'english',
        replace(websearch_to_tsquery('english', ${sanitized})::text, ' & ', ' | ')
      ) AS query
    )
    SELECT c.id, c.tenant_id AS "tenantId", d.title, d.source_path AS "sourcePath",
           d.version, d.updated_at::text AS "updatedAt", c.heading_path AS "headingPath",
           c.content, ts_rank_cd(c.tsv, q.query) AS rank
    FROM chunks c
    CROSS JOIN q
    JOIN documents d ON d.id = c.document_id
    WHERE c.tenant_id = ${tenantId} AND c.tsv @@ q.query
    ORDER BY rank DESC, c.id
    LIMIT ${limit}`;
}
