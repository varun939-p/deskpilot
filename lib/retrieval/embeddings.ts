import { embed, embedMany } from "ai";
import { EMBEDDING, MAX_RETRIES, QUERY_EMBEDDING_CACHE_SIZE, TIMEOUTS } from "@/lib/config";
import { LruCache } from "@/lib/lru";
import { cohere } from "@/lib/providers";

type InputType = "search_document" | "search_query";

function options(inputType: InputType) {
  return { cohere: { inputType, outputDimension: EMBEDDING.dimensions } };
}

/**
 * Query embeddings are cached per process (per warm serverless instance).
 * Repeated and starter questions skip the Cohere round trip and cost nothing.
 */
const queryCache = new LruCache<string, number[]>(QUERY_EMBEDDING_CACHE_SIZE);

const cacheKey = (query: string) => query.trim().toLowerCase().replace(/\s+/g, " ");

export async function embedQuery(query: string): Promise<{ embedding: number[]; cached: boolean }> {
  const key = cacheKey(query);
  const hit = queryCache.get(key);
  if (hit) return { embedding: hit, cached: true };

  const { embedding } = await embed({
    model: cohere().embedding(EMBEDDING.model),
    value: query,
    providerOptions: options("search_query"),
    maxRetries: MAX_RETRIES.embed,
    abortSignal: AbortSignal.timeout(TIMEOUTS.embedMs),
  });
  queryCache.set(key, embedding);
  return { embedding, cached: false };
}

/** Batch-embeds many queries in one call and seeds the cache (used by eval). */
export async function warmQueryEmbeddings(queries: string[]): Promise<void> {
  const missing = [...new Set(queries.map(cacheKey))].filter((q) => !queryCache.get(q));
  if (missing.length === 0) return;
  const { embeddings } = await embedMany({
    model: cohere().embedding(EMBEDDING.model),
    values: missing,
    providerOptions: options("search_query"),
    maxRetries: MAX_RETRIES.embed,
    maxParallelCalls: 1,
  });
  missing.forEach((q, i) => {
    const embedding = embeddings[i];
    if (embedding) queryCache.set(q, embedding);
  });
}

/** Embeds document chunks; the SDK splits into provider-sized batches (96). */
export async function embedDocuments(
  texts: string[],
): Promise<{ embeddings: number[][]; tokens: number }> {
  if (texts.length === 0) return { embeddings: [], tokens: 0 };
  const { embeddings, usage } = await embedMany({
    model: cohere().embedding(EMBEDDING.model),
    values: texts,
    providerOptions: options("search_document"),
    maxRetries: 4,
    maxParallelCalls: 2,
  });
  return { embeddings, tokens: usage.tokens };
}

/** pgvector text format, sent as a bind parameter and cast with ::vector. */
export function toVectorLiteral(embedding: readonly number[]): string {
  return `[${embedding.join(",")}]`;
}
