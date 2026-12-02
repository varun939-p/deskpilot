import type { ChunkRecord } from "./types";

/**
 * The text both the embedding model and the reranker see for a chunk. The
 * heading path ("KYC verification guide > Error codes") gives an otherwise
 * context-free passage its topic — a cheap form of contextual retrieval.
 */
export function contextualChunkText(chunk: Pick<ChunkRecord, "headingPath" | "content">): string {
  return `${chunk.headingPath}\n\n${chunk.content}`;
}
