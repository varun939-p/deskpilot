import { describe, expect, it } from "vitest";
import { citedIds, normalizeCitations } from "@/lib/chat/citations";
import { closestTitles, groundingDecision } from "@/lib/chat/grounding";
import { RATE_LIMIT, REFUSAL_THRESHOLD } from "@/lib/config";
import { LruCache } from "@/lib/lru";
import type { RetrievedChunk } from "@/lib/retrieval/types";
import { memoryRateLimit } from "@/lib/security/rate-limit";

const chunk = (title: string, rerankScore?: number): RetrievedChunk => ({
  id: title,
  tenantId: "novapay",
  title,
  sourcePath: `${title}.md`,
  version: null,
  updatedAt: null,
  headingPath: title,
  content: "",
  scores: { rerankScore },
});

describe("citations", () => {
  it("normalises gpt-oss markers and comma lists to [n]", () => {
    expect(normalizeCitations("Fee is 1.8%【2†L9-L12】 and free【1】.")).toBe("Fee is 1.8%[2] and free[1].");
    expect(normalizeCitations("See [1, 3].")).toBe("See [1][3].");
  });

  it("extracts cited ids in first-appearance order without duplicates", () => {
    expect(citedIds("A [2]. B [1][2]. C【3】.")).toEqual([2, 1, 3]);
  });
});

describe("groundingDecision", () => {
  it("refuses when the top rerank score is below the threshold", () => {
    expect(groundingDecision([chunk("a", REFUSAL_THRESHOLD - 0.01)]).refuse).toBe(true);
    expect(groundingDecision([chunk("a", REFUSAL_THRESHOLD + 0.01)]).refuse).toBe(false);
  });

  it("refuses when nothing was retrieved", () => {
    expect(groundingDecision([])).toEqual({ refuse: true, topScore: null });
  });

  it("does not refuse on missing scores (rerank fallback); the prompt gate applies", () => {
    expect(groundingDecision([chunk("a")])).toEqual({ refuse: false, topScore: null });
  });

  it("suggests distinct titles in rank order", () => {
    expect(closestTitles([chunk("A"), chunk("A"), chunk("B"), chunk("C"), chunk("D")])).toEqual([
      "A",
      "B",
      "C",
    ]);
  });
});

describe("LruCache", () => {
  it("evicts the least recently used entry", () => {
    const cache = new LruCache<string, number>(2);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.get("a"); // a becomes most recent
    cache.set("c", 3);
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe(1);
    expect(cache.get("c")).toBe(3);
    expect(cache.size).toBe(2);
  });

  it("rejects invalid capacity", () => {
    expect(() => new LruCache(0)).toThrow();
  });
});

describe("memoryRateLimit", () => {
  it("allows up to the limit per window, then blocks, then resets", () => {
    const key = `test-${Math.random()}`;
    const start = 1_000_000;
    for (let i = 0; i < RATE_LIMIT.requests; i++) {
      expect(memoryRateLimit(key, start).allowed).toBe(true);
    }
    expect(memoryRateLimit(key, start).allowed).toBe(false);
    expect(memoryRateLimit(key, start + RATE_LIMIT.windowSeconds * 1000).allowed).toBe(true);
  });
});
