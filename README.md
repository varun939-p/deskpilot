# DeskPilot

**A support assistant that answers customer questions from a company's help docs, cites every claim, and says "I couldn't find this in the docs" instead of guessing.**

**Live demo:** https://deskpilot-one.vercel.app &nbsp;·&nbsp; [Design decisions](docs/DECISIONS.md) &nbsp;·&nbsp; [Eval results](eval/results/)

[![CI](https://github.com/varun939-p/deskpilot/actions/workflows/ci.yml/badge.svg)](https://github.com/varun939-p/deskpilot/actions/workflows/ci.yml)

## In 60 seconds

- **Two knowledge bases (multi-tenant):** _NovaPay_, a fictional fintech wallet help center (KYC, UPI, cards, refunds, crypto custody), and a subset of the _FastAPI_ docs. Switch between them in the header.
- **Hybrid retrieval:** Postgres full-text search + pgvector similarity, fused with Reciprocal Rank Fusion, then reranked by a Cohere cross-encoder.
- **Grounded answers:** the LLM only sees the top 5 chunks and must cite them as `[1]`, `[2]`; each citation opens the exact source snippet.
- **Honest refusals:** if the best reranked chunk scores below a threshold tuned on the eval set, the API refuses _before_ calling the LLM and suggests the closest articles.
- **Measured, not vibes:** `npm run eval` compares vector vs. hybrid vs. hybrid + rerank on a golden set (Recall@5, MRR@10, latency), checks refusal accuracy and LLM-judged faithfulness.
- **Hardened:** prompt-injection redaction + delimiter escaping, tenant isolation tests, rate limiting, strict validation, CSP and security headers.

Try: _"What does ERR_KYC_104 mean?"_, _"How long does a refund take to reach my bank?"_, then a follow-up like _"and under the old policy?"_, then something off-topic. Toggle **Retrieval details** to see ranks, RRF and rerank scores and a per-stage latency waterfall.

## Architecture

```mermaid
flowchart LR
  subgraph Ingest["Offline ingest (npm run ingest)"]
    MD["Markdown docs"] --> CH["Heading-aware chunker<br/>400-600 tokens, code/tables intact"]
    CH --> EM["Cohere embed-v4.0<br/>1024d, search_document"]
    EM --> PG[("Neon Postgres<br/>pgvector HNSW + tsvector GIN")]
  end
  subgraph Ask["Per question (POST /api/chat)"]
    Q["Question + history"] --> RW["Rewrite follow-up<br/>gpt-oss-20b"]
    RW --> QE["Embed query<br/>LRU cache"]
    QE --> VS["Vector search, top 30"]
    RW --> FTS["Full-text search, top 30"]
    VS --> RRF["Reciprocal Rank Fusion, k=60"]
    FTS --> RRF
    RRF --> RR["Cohere rerank-v3.5"]
    RR --> GATE{"Top score at least<br/>the threshold?"}
    GATE -- no --> REF["I couldn't find this in the docs<br/>+ 3 closest articles"]
    GATE -- yes --> GUARD["Injection redaction<br/>+ delimiter escaping"]
    GUARD --> LLM["gpt-oss-120b on Groq<br/>answer only from context"]
    LLM --> OUT["Streamed answer<br/>with [n] citations"]
  end
  PG -.-> VS
  PG -.-> FTS
```

Both searches filter by `tenant_id` inside SQL. Keyword search runs concurrently with the embedding call. If rerank fails, results fall back to RRF order and the debug panel flags it.

## Evaluation

Golden set: [`eval/golden.json`](eval/golden.json). Each question lists the source file(s) and an anchor phrase that identifies the relevant chunk (robust to re-chunking), plus a reference answer. Question types: exact terms (error codes, API names), paraphrases, multi-hop, version/freshness (old vs. new refund policy) and unanswerable.

<!-- EVAL:START -->
_Run 2026-12-02 on 42 golden questions (34 answerable; novapay: 32, fastapi: 10). Retrieval latency measured from the eval machine, excluding query embedding (batched and cached up front)._

| Mode | Recall@5 | MRR@10 | p50 retrieval | p95 retrieval |
|---|---|---|---|---|
| `vector` | 1.000 | 0.868 | 118 ms | 130 ms |
| `hybrid` | 1.000 | 0.863 | 119 ms | 232 ms |
| `hybrid_rerank` | 1.000 | 0.887 | 841 ms | 1356 ms |

| MRR@10 by question type | `vector` | `hybrid` | `hybrid_rerank` |
|---|---|---|---|
| exact_term (n=11) | 0.955 | 0.909 | 1.000 |
| paraphrase (n=13) | 0.821 | 0.795 | 0.846 |
| multi_hop (n=7) | 0.857 | 1.000 | 0.929 |
| freshness (n=3) | 0.778 | 0.667 | 0.556 |

- **Refusal gate** (top rerank score < 0.28): 4/8 unanswerable questions refused before the LLM; 0/34 answerable questions wrongly refused.
- **Refusal end-to-end** (score gate + prompt rule): 8/8 unanswerable questions answered with "I couldn't find this in the docs."
- **Faithfulness (LLM-judged by `openai/gpt-oss-20b`, n=12)**: 97.1% of 34 answer claims supported by the retrieved context; 11/12 answers fully supported.
- **Tenant isolation**: 0 cross-tenant chunks across 126 retrievals.
<!-- EVAL:END -->

Metrics are produced by [`scripts/eval.ts`](scripts/eval.ts) from real API calls; raw per-question results are in [`eval/results/`](eval/results/). Faithfulness is **LLM-judged** (claim-by-claim support check), so treat it as an estimate, not ground truth.

**Reading the results**

- **Recall@5 saturates** on a corpus this size (~150 chunks): every mode gets the right source into the top 5. Ranking quality is where they differ. Reranking gives the best MRR@10 (0.887) and is perfect on exact-term questions such as error codes and API names (1.000).
- **Hybrid without rerank was not better than pure vector here** (MRR@10 0.863 vs. 0.868). The OR-relaxed keyword search adds noisy candidates for long conversational questions, though it helped multi-hop questions (1.000). The reranker is what turns the wider candidate pool into better ordering.
- **Freshness is the weak spot.** On old-vs-new refund policy questions the reranker's MRR@10 is 0.556: a cross-encoder scores both policy versions as relevant because it doesn't reason about dates. The sampled freshness answers were still fully supported because the prompt prefers the newer `updated` date. A metadata-aware boost is the next step.
- **Two refusal gates, measured separately.** The score gate alone refuses 4/8 unanswerable questions without refusing any real one; the prompt rule caught the other 4, for 8/8 end-to-end.
- **The one unsupported claim** in the faithfulness sample (fa-04) was an extrapolation ("or in a separate router that is included earlier") that the docs don't state.
- **Latency:** reranking adds about 720 ms at p50 on the Cohere trial tier; vector and keyword retrieval take about 120 ms. The threshold was tuned on the [first run](eval/results/2026-12-02-run1-threshold-0.15.json), where a 0.15 placeholder refused 0/8 unanswerable questions (see [DECISIONS](docs/DECISIONS.md#answering)).

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router), TypeScript (strict), Tailwind CSS 4, deployed on Vercel (`sin1`) |
| LLM | Groq `openai/gpt-oss-120b` (answers), `openai/gpt-oss-20b` (query rewrite, eval judge), via Vercel AI SDK v7 |
| Embeddings / rerank | Cohere `embed-v4.0` (1024 dims, `search_document` / `search_query`) and `rerank-v3.5` via AI SDK `rerank()` |
| Database | Neon Postgres + pgvector (HNSW, cosine) + built-in full-text search (GIN), postgres.js tagged templates |
| Validation / tests | Zod, Vitest, GitHub Actions |
| Rate limiting | Upstash Ratelimit (optional; falls back to a per-instance limiter) |

No LangChain or LlamaIndex: chunking, fusion, the retrieval pipeline, refusal and prompting are plain TypeScript in `lib/` (about 2,000 lines including comments).

## Design decisions and trade-offs

Full reasoning in [docs/DECISIONS.md](docs/DECISIONS.md). The short version:

- **Why hybrid:** embeddings miss exact tokens (`ERR_KYC_104`, `HTTPException`); full-text misses paraphrases. Each covers the other's blind spot.
- **Why RRF with k = 60:** it fuses by rank only, so cosine scores and `ts_rank_cd` never need normalising; k = 60 rewards agreement between retrievers over a lone #1.
- **Why rerank 30 → 5:** a cross-encoder is far more precise than either retriever but slower, so it runs on a short list; 5 chunks (~2.5K tokens) keeps prompts small and citations focused.
- **Chunk size 400–600 tokens, split on headings:** whole procedures stay together; code blocks and tables are never cut; each chunk carries its heading path.
- **Refusal threshold:** chosen from a threshold sweep over answerable vs. unanswerable questions in the eval, and applied before the LLM is called.
- **Postgres instead of a vector DB:** one transactional store for documents, vectors and full-text; tenant filtering is a `WHERE` clause; nothing to sync.

## Security

- **Prompt injection:** retrieved text is wrapped in `<context><source>` delimiters, look-alike tags are neutralised, and paragraphs matching injection patterns are redacted. The system prompt treats sources as untrusted data. A poisoned fixture article (`data/novapay/card-activation.md`) is used by an integration test that checks the answer doesn't comply, including with redaction bypassed.
- **Tenant isolation:** `tenant_id` filter inside both SQL queries, enforced by a composite foreign key. Integration tests and every eval run assert that no cross-tenant chunk is ever returned.
- **API surface:** strict Zod body (unknown keys rejected), server-side tenant allowlist, 500-character messages, 6 history messages, per-IP rate limit (Upstash, or an in-memory fallback with a warning).
- **Admin:** ingestion is CLI-only. The one admin route (`POST /api/admin/retrieve`) needs `Authorization: Bearer $ADMIN_TOKEN` (constant-time compare) and returns 404 in production unless `ADMIN_ROUTES_ENABLED=true`.
- **Output:** answers render as sanitized markdown (`react-markdown` + `rehype-sanitize`, raw HTML skipped, no `dangerouslySetInnerHTML`).
- **Headers:** CSP (`frame-ancestors 'none'`, `connect-src 'self'`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS.
- **Operations:** timeouts and bounded retries on every provider call; rerank and rewrite degrade gracefully; clients get generic errors (no stack traces); structured JSON logs carry latency and token counts but never API keys or message text. Secrets are server-only (never `NEXT_PUBLIC_`). `npm audit` runs in CI.

## Known limitations and next steps

- **Free-tier limits:** Groq allows 8K tokens/min per model and the Cohere trial key allows 10 rerank calls/min, so the public demo can hit rate limits under load. Rerank then falls back to RRF order (flagged in the debug panel). Production keys remove this.
- **Freshness is prompt-level:** both refund policies are retrieved and the model is told to prefer the newer one. A metadata-aware boost or an `effective_from/until` filter would make it deterministic.
- **Static CSP uses `'unsafe-inline'` for scripts** (Next.js inline bootstrap). Nonce-based CSP via `proxy.ts` is the next step; it requires dynamic rendering.
- **In-memory caches are per instance:** query embeddings and the fallback rate limiter don't share state across serverless instances. Redis (Upstash) would make both global.
- **Small golden set:** dozens of questions, so differences of a few points between modes are within noise. Next: grow it from real support tickets and track metrics in CI over time.
- **Next steps:** semantic answer cache, conversation memory summarisation, feedback buttons feeding the golden set, per-tenant document upload with background ingestion (e.g. SQS + Lambda on AWS).

## Run locally

Prerequisites: Node 22+, a Neon (or any Postgres 15+ with pgvector ≥ 0.8) database, Groq and Cohere API keys.

```bash
git clone https://github.com/varun939-p/deskpilot && cd deskpilot
npm install
cp .env.example .env.local        # fill in GROQ_API_KEY, COHERE_API_KEY, DATABASE_URL, ADMIN_TOKEN

npm run db:migrate                # schema, HNSW/GIN indexes
npm run ingest -- --tenant novapay --path ./data/novapay
npm run ingest -- --tenant fastapi --path ./data/fastapi
npm run dev                       # http://localhost:3000

npm run query -- --tenant novapay "What does ERR_KYC_104 mean?"   # compare modes in the terminal
npm test                          # unit tests
npm run test:integration          # live tenant-isolation + prompt-injection tests
npm run eval                      # golden-set evaluation, writes eval/results/
```

## Project layout

```
app/api/chat/route.ts        streaming chat endpoint (validation, rate limit, NDJSON)
app/api/admin/retrieve/      admin-only retrieval inspector
lib/ingest/                  frontmatter, markdown blocks, chunker, idempotent ingest
lib/retrieval/               embeddings + cache, SQL searches, RRF, retrieve()
lib/rerank/                  Cohere rerank with fallback
lib/llm/                     prompts, follow-up rewrite, grounded answer
lib/chat/                    refusal gate, context selection, stream protocol, citations
lib/security/                validation, tenant allowlist, injection guard, rate limit, admin auth
lib/eval/                    retrieval metrics, LLM-judged faithfulness
components/chat/             UI: chat, citations, retrieval details
scripts/                     migrate, ingest, query, eval, fetch-fastapi-docs
db/migrations/               SQL schema
eval/                        golden set and results
```

## Data and licenses

- **NovaPay is fictional.** Every NovaPay article in `data/novapay/` is sample data written for this demo: the company, policies, fees, error codes and contact details are made up. `card-activation.md` deliberately contains a prompt-injection payload for testing.
- **FastAPI docs** in `data/fastapi/` are a subset of the [FastAPI tutorial](https://github.com/fastapi/fastapi/tree/master/docs/en/docs/tutorial), © Sebastián Ramírez, used under the MIT License (copy in [`data/fastapi/LICENSE`](data/fastapi/LICENSE)). Each file's frontmatter links to the pinned source commit.
- DeskPilot's own code is released under the MIT License.
