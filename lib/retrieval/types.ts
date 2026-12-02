import type { TenantId } from "@/lib/tenants";

export const RETRIEVAL_MODES = ["vector", "hybrid", "hybrid_rerank"] as const;
export type RetrievalMode = (typeof RETRIEVAL_MODES)[number];

/** A chunk row joined with its document's metadata. */
export interface ChunkRecord {
  /** bigint ids come back from postgres.js as strings. */
  id: string;
  tenantId: string;
  title: string;
  sourcePath: string;
  version: string | null;
  updatedAt: string | null;
  headingPath: string;
  content: string;
}

export interface ChunkScores {
  vectorRank?: number;
  vectorSimilarity?: number;
  keywordRank?: number;
  keywordScore?: number;
  rrfScore?: number;
  rerankScore?: number;
}

export interface RetrievedChunk extends ChunkRecord {
  scores: ChunkScores;
}

/** Wall-clock milliseconds per stage. Keyword search runs concurrently with embed + vector. */
export interface StageTimings {
  embedMs: number;
  vectorMs: number;
  keywordMs: number;
  fusionMs: number;
  rerankMs: number;
  totalMs: number;
}

export interface RetrievalResult {
  mode: RetrievalMode;
  tenantId: TenantId;
  /** All candidates in final order; callers take the top K they need. */
  chunks: RetrievedChunk[];
  embeddingCached: boolean;
  /** hybrid_rerank only: rerank call failed and we fell back to RRF order. */
  rerankFailed: boolean;
  timings: StageTimings;
}
