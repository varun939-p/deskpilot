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
