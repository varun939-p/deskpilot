import { REFUSAL_THRESHOLD, RETRIEVAL } from "@/lib/config";
import type { RetrievedChunk } from "@/lib/retrieval/types";
import { redactInjections } from "@/lib/security/injection";

export interface GroundingDecision {
  refuse: boolean;
  topScore: number | null;
}

/**
 * Refuse when the best reranked chunk is below the threshold: the docs most
 * likely don't cover the question, so we never hand the LLM a chance to guess.
 * If rerank failed there is no calibrated score; we answer from RRF order and
 * rely on the prompt's own "couldn't find this" rule as the second gate.
 */
export function groundingDecision(
  chunks: readonly RetrievedChunk[],
  threshold = REFUSAL_THRESHOLD,
): GroundingDecision {
  const top = chunks[0];
  if (!top) return { refuse: true, topScore: null };
  const topScore = top.scores.rerankScore ?? null;
  return { refuse: topScore !== null && topScore < threshold, topScore };
}

export interface ContextChunk extends RetrievedChunk {
  redacted: boolean;
}

/** Top-K chunks for the prompt, with suspected injection paragraphs redacted. */
export function selectContext(
  chunks: readonly RetrievedChunk[],
  k: number = RETRIEVAL.contextChunks,
): { chunks: ContextChunk[]; redactedPassages: number } {
  let redactedPassages = 0;
  const selected = chunks.slice(0, k).map((chunk) => {
    const { text, redacted } = redactInjections(chunk.content);
    redactedPassages += redacted;
    return { ...chunk, content: text, redacted: redacted > 0 };
  });
  return { chunks: selected, redactedPassages };
}

/** Distinct document titles in rank order — shown as suggestions on refusal. */
export function closestTitles(chunks: readonly RetrievedChunk[], n = 3): string[] {
  return [...new Set(chunks.map((c) => c.title))].slice(0, n);
}
