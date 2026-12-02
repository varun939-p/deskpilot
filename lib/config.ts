/**
 * Tunable constants for the RAG pipeline. Every number here is referenced in
 * docs/DECISIONS.md with the reasoning behind it.
 */

export const EMBEDDING = {
  model: "embed-v4.0",
  dimensions: 1024,
  /** Cohere accepts up to 96 texts per embed call. */
  batchSize: 96,
} as const;

export const RERANK = {
  model: "rerank-v3.5",
} as const;

export const CHUNKING = {
  /** Merge adjacent small sections until a chunk reaches this size. */
  minTokens: 400,
  /** Hard ceiling; only an oversized code block or table may exceed it. */
  maxTokens: 600,
  /** Trailing prose carried into the next chunk when a section is split. */
  overlapTokens: 80,
} as const;

export const RETRIEVAL = {
  /** Candidates pulled from each of vector and keyword search. */
  candidatesPerSearch: 30,
  /** Reciprocal Rank Fusion constant (Cormack et al., 2009). */
  rrfK: 60,
  /** Chunks passed to the LLM as context. */
  contextChunks: 5,
} as const;

/**
 * Minimum Cohere rerank relevance score of the top chunk required to answer.
 * Below it we refuse without calling the LLM. Tuned from the eval sweep
 * (eval/results/): the highest threshold with zero wrongly refused answerable
 * questions — the lowest answerable top score was 0.293, while 4 of 8
 * unanswerable questions scored below 0.28. Unanswerable questions above it are
 * left to the prompt's own "couldn't find this" rule.
 */
export const REFUSAL_THRESHOLD = 0.28;

export const CHAT_LIMITS = {
  messageMaxChars: 500,
  historyMaxMessages: 6,
  historyMessageMaxChars: 2_000,
} as const;

/** Per-call provider timeouts (ms). Every external call is bounded. */
export const TIMEOUTS = {
  embedMs: 8_000,
  rerankMs: 8_000,
  rewriteMs: 6_000,
  answerFirstChunkMs: 15_000,
  answerTotalMs: 45_000,
} as const;

export const MAX_RETRIES = {
  embed: 2,
  rerank: 1,
  rewrite: 1,
  answer: 1,
} as const;

export const RATE_LIMIT = {
  requests: 10,
  windowSeconds: 60,
} as const;

export const QUERY_EMBEDDING_CACHE_SIZE = 500;

export const REFUSAL_MESSAGE = "I couldn't find this in the docs.";
