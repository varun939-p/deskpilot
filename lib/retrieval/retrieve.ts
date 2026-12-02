import { RETRIEVAL } from "@/lib/config";
import { rerankCandidates } from "@/lib/rerank/rerank";
import type { TenantId } from "@/lib/tenants";
import { embedQuery } from "./embeddings";
import { reciprocalRankFusion } from "./rrf";
import { keywordSearch, vectorSearch, type KeywordHit, type VectorHit } from "./search";
import type { ChunkRecord, RetrievalMode, RetrievalResult, RetrievedChunk } from "./types";

const elapsed = (start: number) => Math.round(performance.now() - start);

async function timed<T>(fn: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = performance.now();
  const value = await fn();
  return { value, ms: elapsed(start) };
}

function toRecord(hit: VectorHit | KeywordHit): ChunkRecord {
  const { id, tenantId, title, sourcePath, version, updatedAt, headingPath, content } = hit;
  return { id, tenantId, title, sourcePath, version, updatedAt, headingPath, content };
}

/**
 * Retrieval pipeline with three modes so they can be compared in eval:
 *   vector         pgvector cosine top 30
 *   hybrid         vector top 30 + Postgres FTS top 30 → RRF (k=60)
 *   hybrid_rerank  hybrid → Cohere rerank of all fused candidates
 * The tenant filter is applied inside both SQL queries.
 */
export async function retrieve(
  query: string,
  tenantId: TenantId,
  mode: RetrievalMode,
): Promise<RetrievalResult> {
  const start = performance.now();
  const limit = RETRIEVAL.candidatesPerSearch;

  // Keyword search needs no embedding, so it runs alongside embed → vector.
  const [vectorBranch, keyword] = await Promise.all([
    (async () => {
      const embedded = await timed(() => embedQuery(query));
      const hits = await timed(() => vectorSearch(embedded.value.embedding, tenantId, limit));
      return { embedded, hits };
    })(),
    mode === "vector" ? null : timed(() => keywordSearch(query, tenantId, limit)),
  ]);

  const timings = {
    embedMs: vectorBranch.embedded.ms,
    vectorMs: vectorBranch.hits.ms,
    keywordMs: keyword?.ms ?? 0,
    fusionMs: 0,
    rerankMs: 0,
    totalMs: 0,
  };
  const vectorHits = vectorBranch.hits.value;
  const embeddingCached = vectorBranch.embedded.value.cached;

  if (mode === "vector" || !keyword) {
    const chunks = vectorHits.map((hit, i) => ({
      ...toRecord(hit),
      scores: { vectorRank: i + 1, vectorSimilarity: hit.similarity },
    }));
    timings.totalMs = elapsed(start);
    return { mode, tenantId, chunks, embeddingCached, rerankFailed: false, timings };
  }

  const fusionStart = performance.now();
  const similarityById = new Map(vectorHits.map((h) => [h.id, h.similarity]));
  const keywordScoreById = new Map(keyword.value.map((h) => [h.id, h.rank]));
  const fused: RetrievedChunk[] = reciprocalRankFusion<VectorHit | KeywordHit>(
    [
      { name: "vector", items: vectorHits },
      { name: "keyword", items: keyword.value },
    ],
    (hit) => hit.id,
    RETRIEVAL.rrfK,
  ).map((entry) => ({
    ...toRecord(entry.item),
    scores: {
      vectorRank: entry.ranks.vector,
      vectorSimilarity: similarityById.get(entry.id),
      keywordRank: entry.ranks.keyword,
      keywordScore: keywordScoreById.get(entry.id),
      rrfScore: entry.score,
    },
  }));
  timings.fusionMs = elapsed(fusionStart);

  if (mode === "hybrid") {
    timings.totalMs = elapsed(start);
    return { mode, tenantId, chunks: fused, embeddingCached, rerankFailed: false, timings };
  }

  const reranked = await timed(() => rerankCandidates(query, fused));
  timings.rerankMs = reranked.ms;
  const outcome = reranked.value;
  const chunks = outcome.ok
    ? outcome.ranking.flatMap(({ index, score }) => {
        const chunk = fused[index];
        return chunk ? [{ ...chunk, scores: { ...chunk.scores, rerankScore: score } }] : [];
      })
    : fused;

  timings.totalMs = elapsed(start);
  return { mode, tenantId, chunks, embeddingCached, rerankFailed: !outcome.ok, timings };
}
