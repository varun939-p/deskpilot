import { describe, expect, it } from "vitest";
import {
  matchesExpected,
  percentile,
  recallAtK,
  reciprocalRankAtK,
  recommendThreshold,
  sweepThresholds,
} from "@/lib/eval/metrics";

const c = (sourcePath: string, content = "") => ({ sourcePath, content });

describe("relevance + ranking metrics", () => {
  const expected = [
    { source: "a.md", contains: "refund window" },
    { source: "b.md" },
  ];

  it("matches by source and markdown-insensitive anchor", () => {
    expect(matchesExpected(c("a.md", "The **refund   window** is 45 days"), expected[0]!)).toBe(true);
    expect(matchesExpected(c("a.md", "Something else"), expected[0]!)).toBe(false);
    expect(matchesExpected(c("x.md", "refund window"), expected[0]!)).toBe(false);
  });

  it("computes recall@k over expected sources", () => {
    const ranked = [c("z.md"), c("a.md", "refund window"), c("y.md"), c("b.md")];
    expect(recallAtK(ranked, expected, 2)).toBe(0.5);
    expect(recallAtK(ranked, expected, 4)).toBe(1);
  });

  it("computes reciprocal rank of the first relevant hit", () => {
    expect(reciprocalRankAtK([c("z.md"), c("b.md")], expected, 10)).toBe(0.5);
    expect(reciprocalRankAtK([c("z.md")], expected, 10)).toBe(0);
  });
});

describe("percentile", () => {
  it("uses nearest-rank", () => {
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(percentile(values, 50)).toBe(50);
    expect(percentile(values, 95)).toBe(100);
    expect(percentile([], 50)).toBe(0);
  });
});

describe("threshold sweep", () => {
  const items = [
    { topScore: 0.9, answerable: true },
    { topScore: 0.3, answerable: true },
    { topScore: 0.05, answerable: false },
    { topScore: 0.2, answerable: false },
  ];

  it("counts refusals per threshold", () => {
    const [row] = sweepThresholds(items, [0.25]);
    expect(row).toMatchObject({
      unanswerableRefused: 2,
      answerableRefused: 0,
      balancedAccuracy: 1,
    });
  });

  it("recommends the threshold that refuses most unanswerables with no false refusals", () => {
    const rows = sweepThresholds(items, [0.1, 0.25, 0.28, 0.5]);
    // 0.5 refuses both unanswerables but also an answerable one (0.3) → excluded
    expect(recommendThreshold(rows)?.threshold).toBe(0.25);
    // allowing 50% false refusals makes 0.5 eligible, but 0.25 already refuses both
    expect(recommendThreshold(rows, 0.5)?.threshold).toBe(0.25);
  });
});
