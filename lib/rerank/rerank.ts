import { rerank } from "ai";
import { MAX_RETRIES, RERANK, TIMEOUTS } from "@/lib/config";
import { errorSummary, log } from "@/lib/log";
import { cohere } from "@/lib/providers";
import { contextualChunkText } from "@/lib/retrieval/chunk-text";
import type { ChunkRecord } from "@/lib/retrieval/types";

export type RerankOutcome =
  | { ok: true; ranking: { index: number; score: number }[] }
  | { ok: false; error: string };

/**
 * Scores every candidate against the query with Cohere's cross-encoder.
 * Cohere bills per search (up to 100 docs), so ranking all candidates costs
 * the same as ranking 5 and lets eval compute MRR@10. Never throws: callers
 * fall back to fusion order when it fails.
 */
export async function rerankCandidates(
  query: string,
  chunks: readonly ChunkRecord[],
): Promise<RerankOutcome> {
  if (chunks.length === 0) return { ok: true, ranking: [] };
  try {
    const { ranking } = await rerank({
      model: cohere().reranking(RERANK.model),
      query,
      documents: chunks.map(contextualChunkText),
      topN: chunks.length,
      maxRetries: MAX_RETRIES.rerank,
      abortSignal: AbortSignal.timeout(TIMEOUTS.rerankMs),
    });
    return {
      ok: true,
      ranking: ranking.map((r) => ({ index: r.originalIndex, score: r.score })),
    };
  } catch (error) {
    const summary = errorSummary(error);
    log.warn("rerank_failed", { error: summary, candidates: chunks.length });
    return { ok: false, error: summary };
  }
}
