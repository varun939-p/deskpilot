import { describe, expect, it } from "vitest";
import { reciprocalRankFusion } from "@/lib/retrieval/rrf";

const id = (x: string) => x;

describe("reciprocalRankFusion", () => {
  it("computes 1/(k + rank) summed across lists", () => {
    const fused = reciprocalRankFusion(
      [
        { name: "vector", items: ["a", "b"] },
        { name: "keyword", items: ["b", "c"] },
      ],
      id,
      60,
    );
    const byId = Object.fromEntries(fused.map((f) => [f.id, f]));
    expect(byId.a?.score).toBeCloseTo(1 / 61, 12);
    expect(byId.b?.score).toBeCloseTo(1 / 62 + 1 / 61, 12);
    expect(byId.c?.score).toBeCloseTo(1 / 62, 12);
    expect(byId.b?.ranks).toEqual({ vector: 2, keyword: 1 });
  });

  it("ranks an item found by both retrievers above items found by one", () => {
    const fused = reciprocalRankFusion(
      [
        { name: "vector", items: ["only-vector", "both"] },
        { name: "keyword", items: ["only-keyword", "both"] },
      ],
      id,
    );
    expect(fused[0]?.id).toBe("both");
  });

  it("preserves order for a single list", () => {
    const fused = reciprocalRankFusion([{ name: "vector", items: ["x", "y", "z"] }], id);
    expect(fused.map((f) => f.id)).toEqual(["x", "y", "z"]);
  });

  it("breaks score ties deterministically by best rank, then id", () => {
    const fused = reciprocalRankFusion(
      [
        { name: "vector", items: ["a", "b"] },
        { name: "keyword", items: ["b", "a"] },
      ],
      id,
    );
    expect(fused[0]?.score).toBeCloseTo(fused[1]?.score ?? 0, 12);
    expect(fused.map((f) => f.id)).toEqual(["a", "b"]);
  });

  it("ignores duplicates within the same list", () => {
    const fused = reciprocalRankFusion([{ name: "vector", items: ["a", "a"] }], id, 60);
    expect(fused).toHaveLength(1);
    expect(fused[0]?.score).toBeCloseTo(1 / 61, 12);
  });

  it("k=60 rewards agreement between retrievers; a tiny k lets a lone #1 dominate", () => {
    const lists = [
      { name: "vector", items: ["solo", "agreed"] },
      { name: "keyword", items: ["other", "x", "agreed"] },
    ];
    // k=60: 1/62 + 1/63 ≈ 0.0320 beats 1/61 ≈ 0.0164
    expect(reciprocalRankFusion(lists, id, 60)[0]?.id).toBe("agreed");
    // k=0: 1/1 = 1 beats 1/2 + 1/3 ≈ 0.83
    expect(reciprocalRankFusion(lists, id, 0)[0]?.id).not.toBe("agreed");
  });

  it("handles empty input", () => {
    expect(reciprocalRankFusion([], id)).toEqual([]);
  });
});
