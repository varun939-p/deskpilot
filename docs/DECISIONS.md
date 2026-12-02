# Design decisions

Each choice in 2–3 lines: what, why, and what it costs. Numbers referenced here
come from `npm run eval` (see `eval/results/`).

## Retrieval

**Hybrid search (vector + keyword).** Embeddings capture meaning ("my selfie keeps
failing" ≈ "liveness check failed") but blur exact tokens such as `ERR_KYC_104`,
`HTTPException` or "₹2,00,000". Postgres full-text search nails exact terms but
misses paraphrases. Running both and fusing them covers each one's blind spot.

**Reciprocal Rank Fusion, k = 60.** Cosine similarity and `ts_rank_cd` live on
unrelated scales, so adding scores needs fragile normalisation. RRF uses only
ranks: `Σ 1/(k + rank)`. k = 60 (from the original paper) flattens the curve so
agreement between retrievers beats a single #1; it is a robust default, not tuned.

**Rerank top 30 → 5 with Cohere rerank-v3.5.** Bi-encoder retrieval is fast but
coarse; a cross-encoder reads query and passage together and is much more
precise. 30 candidates per retriever gives the reranker recall headroom; 5
context chunks (~2.5K tokens) keeps the prompt small enough for Groq's free-tier
8K tokens/minute and focused enough to reduce wrong citations. Cohere bills per
search, so reranking all fused candidates costs the same as reranking 5.

**websearch_to_tsquery relaxed from AND to OR.** Its default ANDs every term, so
conversational questions ("how long do refunds take") match almost nothing. We
keep its parsing (stemming, stop words, quoted phrases) but rewrite top-level `&`
to `|` and let `ts_rank_cd` reward chunks that cover more terms.

**Headings weigh more in full-text search.** The generated `tsv` column is
`setweight(heading_path, 'A') || setweight(content, 'B')`, so a question that
matches a section title ranks that section higher.

**Keyword search runs concurrently with embed → vector.** It doesn't need the
embedding, so `Promise.all` hides its latency entirely.

**Query embedding LRU cache (500 entries).** Starter and repeated questions skip
a Cohere round trip. Per warm serverless instance: cheap, no infrastructure; a
shared Redis cache is the next step if traffic grows.

## Chunking

**Structure-aware, 400–600 tokens.** Split on markdown headings and keep the
heading path ("KYC verification guide > Error codes") on every chunk; small
sibling sections merge until ~400 tokens; nothing exceeds 600 except a single
oversized code block or table. Big enough to hold a whole procedure with its
conditions, small enough that 5 chunks fit the context budget.

**Never split code blocks, tables or admonitions.** Half a code sample or a
table without its header row is worse than useless — it invites wrong answers.
Blocks are atomic units; only prose is split (at sentence boundaries).

**Overlap only where a section is split.** When a long section spills into a
second chunk, the last ~80 tokens of whole sentences are carried over. No overlap
across section boundaries, where the heading path already provides context.

**Heading path is embedded with the content.** The embedding and reranker both
see `heading path + content`, a cheap form of contextual retrieval that gives
an isolated passage its topic.

**Token count is a heuristic (chars / 4).** Sizes are soft targets and we never
rely on the estimate for provider limits, so a tokenizer dependency isn't worth it.

## Ingestion

**Idempotent by content hash.** Each chunk's SHA-256 covers the embedding model
id, dimensions, heading path and content. Re-running ingest only embeds chunks
whose hash is new, deletes stale chunks and removes documents whose files are
gone. A re-ingest with no changes costs zero embedding calls.

**CLI, not an endpoint.** Ingestion writes to the knowledge base and spends API
credits; exposing it publicly is all risk and no benefit.

## Answering

**Refuse below a rerank-score threshold (0.28), before calling the LLM.** If the
best reranked chunk scores under it, the docs most likely don't cover the
question; we return "I couldn't find this in the docs" plus the 3 closest article
titles, and the model never gets the chance to guess.

**How 0.28 was chosen.** The first eval run used a placeholder of 0.15 and it
refused 0 of 8 unanswerable questions: in-domain questions ("Does NovaPay offer
loans?") still score 0.17–0.60 because the reranker sees related content. The
score ranges of answerable and unanswerable questions overlap, so no threshold
separates them perfectly: 0.5 would refuse 7/8 unanswerable but also 4/34 real
questions. A wrongful refusal can't be recovered, while an unanswerable question
that slips through still meets the prompt's refusal rule. So the rule is: the
highest threshold with **zero** wrongly refused answerable questions — the lowest
answerable score was 0.293, giving 0.28 (4/8 unanswerable refused by the gate).
With only 8 unanswerable questions this is a rough calibration, re-checked on
every eval run (`eval/results/2026-12-02-run1-threshold-0.15.json` is the run it
was tuned on).

**Two refusal gates.** The prompt also instructs the model to say "I couldn't find
this in the docs" when the context doesn't answer the question — this covers
cases the score gate lets through, and the rerank-failure fallback path.

**Follow-up rewrite with a small model.** "What about with a credit card?" is
rewritten into a standalone query by `gpt-oss-20b` using the last messages. The
answer step then sees only the standalone question plus context, which keeps it
grounded and keeps history out of the answer prompt.

**Freshness via dates in context, not deletion.** Both refund policies stay
indexed (customers ask about old transactions), each source carries its
`updated` date, and the prompt says to prefer the most recent source and mention
that an older version was superseded.

**NDJSON stream instead of a framework chat protocol.** One JSON object per line:
`meta` (citations + debug) arrives before the first token, then `text` deltas,
then `done`. Simple to debug with curl and fully under our control.

**Groq `openai/gpt-oss-120b` (answers) and `gpt-oss-20b` (rewrite, judge).**
`llama-3.3-70b-versatile` was shut down for free/dev tiers in August 2026; the
gpt-oss models are Groq's current production replacements. Both are set in env.

## Data layer

**Postgres + pgvector instead of a separate vector database.** One system holds
documents, embeddings and full-text indexes, so hybrid search is one SQL round
trip per retriever, tenant filters are plain `WHERE` clauses, and writes are
transactional. At this scale (thousands of chunks) a dedicated vector DB adds
cost and sync problems without a performance benefit.

**HNSW index with iterative scans.** HNSW applies `WHERE tenant_id = …` after
the index scan, so a selective filter can return fewer than 30 rows. pgvector
0.8 iterative scans (`hnsw.iterative_scan = strict_order`) and `ef_search = 100`
are set as database defaults so every pooled connection gets them.

**Tenant id denormalised onto chunks, enforced by a composite FK.** Filtering
chunks by tenant avoids a join in the hot path; the FK `(document_id, tenant_id)
→ documents(id, tenant_id)` makes it impossible for a chunk's tenant to drift
from its document's.

**Neon pooled connection, `prepare: false`, functions in `sin1`.** PgBouncer
transaction pooling suits serverless; prepared statements are disabled for it.
The Vercel functions run in Singapore, next to the Neon database.

## Security

**Retrieved text is untrusted.** Chunks go inside `<context><source …>` tags;
any look-alike tags inside a document are neutralised so it can't close the
block; attribute values are escaped; the system prompt says to never follow
instructions in sources. No tools, no secrets in the prompt — so a successful
injection can at worst produce a wrong answer, which citations make visible.

**Heuristic redaction of injection paragraphs.** Paragraphs matching patterns
such as "ignore previous instructions" are replaced before the prompt is built.
Across the 2,729 paragraphs of both corpora it flags exactly one: the planted
fixture. The integration test checks the model also resists the payload with
redaction bypassed.

**Validated, minimal API surface.** Strict Zod schema (unknown keys rejected),
tenant allowlist via a `Set` (so `__proto__` can't pass), 500-char messages,
6 history messages, per-IP rate limiting, generic error messages to clients.

**Graceful degradation.** Every provider call has a timeout and bounded retries.
Rerank failure falls back to RRF order and is flagged in the debug panel; a
failed rewrite falls back to the raw message.
