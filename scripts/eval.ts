import "./load-env";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { normalizeCitations } from "@/lib/chat/citations";
import { groundingDecision, selectContext } from "@/lib/chat/grounding";
import { CHUNKING, EMBEDDING, REFUSAL_MESSAGE, REFUSAL_THRESHOLD, RERANK, RETRIEVAL } from "@/lib/config";
import { closeDb, db } from "@/lib/db/client";
import { env } from "@/lib/env";
import { judgeFaithfulness, type ClaimVerdict } from "@/lib/eval/faithfulness";
import {
  CATEGORIES,
  goldenSetSchema,
  matchesExpected,
  mean,
  percentile,
  recallAtK,
  reciprocalRankAtK,
  recommendThreshold,
  sweepThresholds,
  type GoldenItem,
} from "@/lib/eval/metrics";
import { generateAnswer } from "@/lib/llm/answer";
import { warmQueryEmbeddings } from "@/lib/retrieval/embeddings";
import { retrieve } from "@/lib/retrieval/retrieve";
import { RETRIEVAL_MODES, type RetrievalMode, type RetrievalResult } from "@/lib/retrieval/types";
import { TENANTS } from "@/lib/tenants";

/**
 * Offline evaluation. Usage:
 *   npm run eval                      # retrieval + refusal + faithfulness on 12 answers
 *   npm run eval -- --faithfulness all
 *   npm run eval -- --faithfulness 0  # skip LLM-judged faithfulness
 * Every number printed or saved is computed here from real calls.
 */

const GOLDEN_PATH = path.join(process.cwd(), "eval", "golden.json");
const RESULTS_DIR = path.join(process.cwd(), "eval", "results");
const README_PATH = path.join(process.cwd(), "README.md");
const SWEEP = [0.1, 0.15, 0.2, 0.22, 0.24, 0.26, 0.28, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (n: number, digits = 3) => Number(n.toFixed(digits));

/** Spaces calls evenly to stay under a provider's per-minute cap (Cohere trial: 10/min). */
function pacer(perMinute: number) {
  const interval = 60_000 / perMinute;
  let next = 0;
  return async () => {
    const now = Date.now();
    const wait = Math.max(0, next - now);
    next = Math.max(now, next) + interval;
    if (wait > 0) await sleep(wait);
  };
}

interface ModeRun {
  item: GoldenItem;
  result: RetrievalResult;
  recall5: number;
  rr10: number;
  crossTenantChunks: number;
}

/** Every anchor must exist in some indexed chunk, or recall would silently read 0. */
async function validateAnchors(items: GoldenItem[]): Promise<void> {
  const rows = await db()<{ tenantId: string; sourcePath: string; content: string }[]>`
    SELECT c.tenant_id AS "tenantId", d.source_path AS "sourcePath", c.content
    FROM chunks c JOIN documents d ON d.id = c.document_id`;
  const problems = items.flatMap((item) =>
    item.expected
      .filter((e) => !rows.some((r) => r.tenantId === item.tenant && matchesExpected(r, e)))
      .map((e) => `${item.id}: "${e.contains ?? ""}" not found in any chunk of ${e.source}`),
  );
  if (problems.length > 0) throw new Error(`Golden set anchors invalid:\n${problems.join("\n")}`);
}

async function runMode(
  mode: RetrievalMode,
  items: GoldenItem[],
  paceRerank: () => Promise<void>,
): Promise<{ runs: ModeRun[]; rerankFallbacks: number }> {
  const runs: ModeRun[] = [];
  let rerankFallbacks = 0;
  for (const [index, item] of items.entries()) {
    let result: RetrievalResult | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (mode === "hybrid_rerank") await paceRerank();
      result = await retrieve(item.question, item.tenant, mode);
      if (!result.rerankFailed) break;
      await sleep(15_000); // rate-limited: back off and retry
    }
    if (!result) throw new Error("unreachable");
    if (result.rerankFailed) rerankFallbacks++;
    runs.push({
      item,
      result,
      recall5: recallAtK(result.chunks, item.expected, 5),
      rr10: reciprocalRankAtK(result.chunks, item.expected, 10),
      crossTenantChunks: result.chunks.filter((c) => c.tenantId !== item.tenant).length,
    });
    process.stdout.write(`\r  ${mode.padEnd(14)} ${index + 1}/${items.length}`);
  }
  process.stdout.write("\n");
  return { runs, rerankFallbacks };
}

function summarize(runs: ModeRun[]) {
  const answerable = runs.filter((r) => r.item.category !== "unanswerable");
  const latencies = runs.map((r) => r.result.timings.totalMs);
  const byCategory = Object.fromEntries(
    CATEGORIES.filter((c) => c !== "unanswerable").map((category) => {
      const subset = answerable.filter((r) => r.item.category === category);
      return [
        category,
        {
          n: subset.length,
          recall5: round(mean(subset.map((r) => r.recall5))),
          mrr10: round(mean(subset.map((r) => r.rr10))),
        },
      ];
    }),
  );
  return {
    questions: answerable.length,
    recall5: round(mean(answerable.map((r) => r.recall5))),
    mrr10: round(mean(answerable.map((r) => r.rr10))),
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    byCategory,
  };
}

/** Round-robin across categories and tenants so the sample isn't all one kind. */
function stratifiedSample(runs: ModeRun[], size: number): ModeRun[] {
  const groups = new Map<string, ModeRun[]>();
  for (const run of runs) {
    const key = `${run.item.tenant}:${run.item.category}`;
    groups.set(key, [...(groups.get(key) ?? []), run]);
  }
  const queues = [...groups.values()];
  const sample: ModeRun[] = [];
  while (sample.length < size && queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next && sample.length < size) sample.push(next);
    }
  }
  return sample;
}

interface FaithfulnessRow {
  id: string;
  category: string;
  answer: string;
  llmRefused: boolean;
  score: number | null;
  claims: ClaimVerdict[];
}

/** Generates the answer exactly as the chat API would (same context selection and prompt). */
async function answerFor(run: ModeRun): Promise<{ answer: string; llmRefused: boolean }> {
  const answer = normalizeCitations(
    await generateAnswer({
      question: run.item.question,
      chunks: selectContext(run.result.chunks).chunks,
      tenantName: TENANTS[run.item.tenant].name,
    }),
  );
  // A full refusal starts with the phrase (typographic apostrophes normalised).
  const llmRefused = answer.replace(/’/g, "'").trim().startsWith(REFUSAL_MESSAGE);
  return { answer, llmRefused };
}

async function runFaithfulness(runs: ModeRun[], size: number): Promise<FaithfulnessRow[]> {
  const rows: FaithfulnessRow[] = [];
  const sample = stratifiedSample(runs, size);
  for (const [index, run] of sample.entries()) {
    const context = selectContext(run.result.chunks).chunks;
    const { answer, llmRefused } = await answerFor(run);
    const verdict = llmRefused ? { claims: [], score: null } : await judgeFaithfulness(answer, context);
    rows.push({ id: run.item.id, category: run.item.category, answer, llmRefused, ...verdict });
    process.stdout.write(`\r  faithfulness   ${index + 1}/${sample.length}`);
  }
  process.stdout.write("\n");
  return rows;
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      faithfulness: { type: "string", default: "12" },
      "rerank-rpm": { type: "string", default: "9" },
    },
  });
  const items = goldenSetSchema.parse(JSON.parse(await readFile(GOLDEN_PATH, "utf8")));
  const answerableItems = items.filter((i) => i.category !== "unanswerable");
  console.log(`Golden set: ${items.length} questions (${answerableItems.length} answerable)`);

  await validateAnchors(items);
  await warmQueryEmbeddings(items.map((i) => i.question));

  const paceRerank = pacer(Number(values["rerank-rpm"]));
  const modeRuns = {} as Record<RetrievalMode, ModeRun[]>;
  const modes = {} as Record<RetrievalMode, ReturnType<typeof summarize>>;
  let rerankFallbacks = 0;
  for (const mode of RETRIEVAL_MODES) {
    const { runs, rerankFallbacks: fallbacks } = await runMode(mode, items, paceRerank);
    modeRuns[mode] = runs;
    modes[mode] = summarize(runs);
    rerankFallbacks += fallbacks;
  }

  const crossTenantChunks = Object.values(modeRuns)
    .flat()
    .reduce((sum, r) => sum + r.crossTenantChunks, 0);

  // Refusal: decided on the top rerank score, exactly as the chat API does.
  const reranked = modeRuns.hybrid_rerank;
  const scored = reranked.map((r) => ({
    topScore: groundingDecision(r.result.chunks).topScore,
    answerable: r.item.category !== "unanswerable",
  }));
  const [atConfigured] = sweepThresholds(scored, [REFUSAL_THRESHOLD]);
  const sweep = sweepThresholds(scored, SWEEP);
  const recommended = recommendThreshold(sweep);

  // End-to-end refusal: unanswerable questions that pass the score gate reach
  // the LLM, whose prompt also requires "I couldn't find this in the docs".
  const passedGate = reranked.filter(
    (r) => r.item.category === "unanswerable" && !groundingDecision(r.result.chunks).refuse,
  );
  const secondGate: { id: string; llmRefused: boolean; answer: string }[] = [];
  for (const run of passedGate) secondGate.push({ id: run.item.id, ...(await answerFor(run)) });
  const unanswerableTotal = atConfigured?.unanswerableTotal ?? 0;
  const endToEndRefused =
    (atConfigured?.unanswerableRefused ?? 0) + secondGate.filter((s) => s.llmRefused).length;

  const faithSize =
    values.faithfulness === "all" ? answerableItems.length : Number(values.faithfulness ?? 0);
  const eligible = reranked.filter(
    (r) => r.item.category !== "unanswerable" && !groundingDecision(r.result.chunks).refuse,
  );
  const faithfulness = faithSize > 0 ? await runFaithfulness(eligible, faithSize) : [];
  const judged = faithfulness.filter((f) => f.score !== null);
  const totalClaims = judged.reduce((s, f) => s + f.claims.length, 0);
  const supportedClaims = judged.reduce((s, f) => s + f.claims.filter((c) => c.supported).length, 0);

  const date = new Date().toISOString().slice(0, 10);
  const summary = {
    date,
    config: {
      llm: env().GROQ_MODEL,
      judge: env().GROQ_FAST_MODEL,
      embedding: `${EMBEDDING.model} (${EMBEDDING.dimensions}d)`,
      reranker: RERANK.model,
      candidatesPerSearch: RETRIEVAL.candidatesPerSearch,
      rrfK: RETRIEVAL.rrfK,
      contextChunks: RETRIEVAL.contextChunks,
      chunking: CHUNKING,
      refusalThreshold: REFUSAL_THRESHOLD,
    },
    goldenSet: {
      total: items.length,
      answerable: answerableItems.length,
      byTenant: Object.fromEntries(
        Object.keys(TENANTS).map((t) => [t, items.filter((i) => i.tenant === t).length]),
      ),
    },
    retrieval: modes,
    refusal: {
      atConfiguredThreshold: atConfigured,
      endToEndUnanswerableRefused: endToEndRefused,
      unanswerableTotal,
      secondGate,
      recommended,
      sweep,
    },
    faithfulness: {
      sampleSize: faithfulness.length,
      judged: judged.length,
      llmRefused: faithfulness.filter((f) => f.llmRefused).length,
      meanScore: judged.length ? round(mean(judged.map((f) => f.score ?? 0))) : null,
      claimSupportRate: totalClaims ? round(supportedClaims / totalClaims) : null,
      fullySupportedAnswers: judged.filter((f) => f.score === 1).length,
      totalClaims,
    },
    security: {
      retrievals: Object.values(modeRuns).flat().length,
      crossTenantChunks,
    },
    rerankFallbacks,
  };

  const table = [
    `| Mode | Recall@5 | MRR@10 | p50 retrieval | p95 retrieval |`,
    `|---|---|---|---|---|`,
    ...RETRIEVAL_MODES.map(
      (m) =>
        `| \`${m}\` | ${modes[m].recall5.toFixed(3)} | ${modes[m].mrr10.toFixed(3)} | ${modes[m].p50Ms} ms | ${modes[m].p95Ms} ms |`,
    ),
  ];
  // Recall@5 saturates on a corpus this size, so the per-type view uses MRR@10.
  const categoryTable = [
    `| MRR@10 by question type | ${RETRIEVAL_MODES.map((m) => `\`${m}\``).join(" | ")} |`,
    `|---|${RETRIEVAL_MODES.map(() => "---").join("|")}|`,
    ...CATEGORIES.filter((c) => c !== "unanswerable").map(
      (c) =>
        `| ${c} (n=${modes.vector.byCategory[c]?.n ?? 0}) | ${RETRIEVAL_MODES.map((m) => modes[m].byCategory[c]?.mrr10.toFixed(3) ?? "–").join(" | ")} |`,
    ),
  ];
  const f = summary.faithfulness;
  const lines: (string | null)[] = [
    `_Run ${date} on ${items.length} golden questions (${answerableItems.length} answerable; ${Object.entries(summary.goldenSet.byTenant).map(([t, n]) => `${t}: ${n}`).join(", ")}). Retrieval latency measured from the eval machine, excluding query embedding (batched and cached up front)._`,
    "",
    ...table,
    "",
    ...categoryTable,
    "",
    `- **Refusal gate** (top rerank score < ${REFUSAL_THRESHOLD}): ${atConfigured?.unanswerableRefused}/${unanswerableTotal} unanswerable questions refused before the LLM; ${atConfigured?.answerableRefused}/${atConfigured?.answerableTotal} answerable questions wrongly refused.`,
    `- **Refusal end-to-end** (score gate + prompt rule): ${endToEndRefused}/${unanswerableTotal} unanswerable questions answered with "${REFUSAL_MESSAGE}"`,
    f.judged > 0
      ? `- **Faithfulness (LLM-judged by \`${summary.config.judge}\`, n=${f.judged})**: ${pct(f.claimSupportRate ?? 0)} of ${f.totalClaims} answer claims supported by the retrieved context; ${f.fullySupportedAnswers}/${f.judged} answers fully supported.${f.llmRefused ? ` The LLM declined ${f.llmRefused} of ${f.sampleSize} sampled answerable questions.` : ""}`
      : `- **Faithfulness**: not run.`,
    `- **Tenant isolation**: ${crossTenantChunks} cross-tenant chunks across ${summary.security.retrievals} retrievals.`,
    rerankFallbacks ? `- Rerank fell back to RRF order ${rerankFallbacks} time(s) (rate limits).` : null,
  ];
  const markdown = lines.filter((line) => line !== null).join("\n");

  console.log(`\n${markdown}\n`);
  console.log("Threshold sweep (hybrid_rerank top score):");
  console.table(
    sweep.map((r) => ({
      threshold: r.threshold,
      "unanswerable refused": `${r.unanswerableRefused}/${r.unanswerableTotal}`,
      "answerable refused": `${r.answerableRefused}/${r.answerableTotal}`,
      "balanced acc": r.balancedAccuracy.toFixed(3),
    })),
  );
  console.log(
    `Recommended threshold (most unanswerables refused, zero false refusals): ${recommended?.threshold} (configured: ${REFUSAL_THRESHOLD})`,
  );

  const details = {
    perQuestion: items.map((item) => ({
      id: item.id,
      tenant: item.tenant,
      category: item.category,
      question: item.question,
      ...Object.fromEntries(
        RETRIEVAL_MODES.map((mode) => {
          const run = modeRuns[mode].find((r) => r.item.id === item.id);
          return [
            mode,
            run && {
              recall5: run.recall5,
              rr10: run.rr10,
              totalMs: run.result.timings.totalMs,
              topScore: run.result.chunks[0]?.scores.rerankScore ?? null,
              top5: run.result.chunks.slice(0, 5).map((c) => `${c.sourcePath} :: ${c.headingPath}`),
            },
          ];
        }),
      ),
    })),
    faithfulness,
  };

  await mkdir(RESULTS_DIR, { recursive: true });
  await writeFile(path.join(RESULTS_DIR, `${date}.json`), JSON.stringify({ summary, ...details }, null, 2));
  await writeFile(path.join(RESULTS_DIR, "latest.md"), `${markdown}\n`);

  const readme = await readFile(README_PATH, "utf8").catch(() => null);
  const markers = /<!-- EVAL:START -->[\s\S]*<!-- EVAL:END -->/;
  if (readme && markers.test(readme)) {
    await writeFile(README_PATH, readme.replace(markers, `<!-- EVAL:START -->\n${markdown}\n<!-- EVAL:END -->`));
    console.log("README.md eval section updated.");
  }
  console.log(`Saved eval/results/${date}.json and eval/results/latest.md`);
}

main()
  .catch((error: unknown) => {
    console.error("Eval failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
