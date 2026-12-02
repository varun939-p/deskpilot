import { z } from "zod";
import { TENANT_IDS } from "@/lib/tenants";

export const CATEGORIES = ["exact_term", "paraphrase", "multi_hop", "freshness", "unanswerable"] as const;

export const goldenItemSchema = z.object({
  id: z.string(),
  tenant: z.enum(TENANT_IDS),
  category: z.enum(CATEGORIES),
  question: z.string().min(1),
  expected: z.array(z.object({ source: z.string(), contains: z.string().optional() })),
  reference_answer: z.string(),
});
export const goldenSetSchema = z.array(goldenItemSchema);

export type GoldenItem = z.infer<typeof goldenItemSchema>;
export type ExpectedSource = GoldenItem["expected"][number];

interface RankedChunk {
  sourcePath: string;
  content: string;
}

/** Whitespace/markdown-insensitive containment, so anchors survive formatting. */
export function normalizeText(text: string): string {
  return text.replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * A retrieved chunk is relevant to an expected source if it comes from that
 * file and contains the anchor text. Anchors (not chunk ids) keep the golden
 * set valid when chunking parameters change.
 */
export function matchesExpected(chunk: RankedChunk, expected: ExpectedSource): boolean {
  if (chunk.sourcePath !== expected.source) return false;
  return !expected.contains || normalizeText(chunk.content).includes(normalizeText(expected.contains));
}

/** Share of expected sources found in the top k. */
export function recallAtK(ranked: readonly RankedChunk[], expected: readonly ExpectedSource[], k: number): number {
  if (expected.length === 0) return 0;
  const top = ranked.slice(0, k);
  const found = expected.filter((e) => top.some((chunk) => matchesExpected(chunk, e))).length;
  return found / expected.length;
}

/** 1 / rank of the first relevant chunk within the top k (0 if none). */
export function reciprocalRankAtK(
  ranked: readonly RankedChunk[],
  expected: readonly ExpectedSource[],
  k: number,
): number {
  const index = ranked
    .slice(0, k)
    .findIndex((chunk) => expected.some((e) => matchesExpected(chunk, e)));
  return index === -1 ? 0 : 1 / (index + 1);
}

/** Nearest-rank percentile. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))] ?? 0;
}

export const mean = (values: readonly number[]) =>
  values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;

export interface ThresholdRow {
  threshold: number;
  unanswerableRefused: number;
  unanswerableTotal: number;
  answerableRefused: number;
  answerableTotal: number;
  /** Mean of (correct refusals rate) and (correct answers rate). */
  balancedAccuracy: number;
}

/** Refusal behaviour for each candidate threshold on the top rerank score. */
export function sweepThresholds(
  items: readonly { topScore: number | null; answerable: boolean }[],
  thresholds: readonly number[],
): ThresholdRow[] {
  const unanswerable = items.filter((i) => !i.answerable);
  const answerable = items.filter((i) => i.answerable);
  const refused = (score: number | null, t: number) => score === null || score < t;
  return thresholds.map((threshold) => {
    const unanswerableRefused = unanswerable.filter((i) => refused(i.topScore, threshold)).length;
    const answerableRefused = answerable.filter((i) => refused(i.topScore, threshold)).length;
    const tpr = unanswerable.length ? unanswerableRefused / unanswerable.length : 1;
    const tnr = answerable.length ? 1 - answerableRefused / answerable.length : 1;
    return {
      threshold,
      unanswerableRefused,
      unanswerableTotal: unanswerable.length,
      answerableRefused,
      answerableTotal: answerable.length,
      balancedAccuracy: (tpr + tnr) / 2,
    };
  });
}

/**
 * Threshold that refuses the most unanswerable questions while wrongly refusing
 * at most `maxFalseRefusalRate` of answerable ones. A wrongful refusal can't be
 * recovered, whereas an unanswerable question that slips past this gate still
 * meets the prompt's own "couldn't find this" rule. Ties → lower threshold.
 */
export function recommendThreshold(
  rows: readonly ThresholdRow[],
  maxFalseRefusalRate = 0,
): ThresholdRow | undefined {
  return [...rows]
    .filter((r) => r.answerableRefused <= maxFalseRefusalRate * r.answerableTotal)
    .sort((a, b) => b.unanswerableRefused - a.unanswerableRefused || a.threshold - b.threshold)[0];
}
