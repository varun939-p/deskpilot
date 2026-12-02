export interface RankedList<T> {
  /** Label recorded in `ranks`, e.g. "vector" or "keyword". */
  name: string;
  /** Best match first. */
  items: readonly T[];
}

export interface FusedItem<T> {
  id: string;
  item: T;
  score: number;
  /** 1-based rank of the item in each list it appeared in. */
  ranks: Record<string, number>;
}

/**
 * Reciprocal Rank Fusion: score(d) = Σ_lists 1 / (k + rank_list(d)).
 *
 * Uses only ranks, so it needs no score normalisation between cosine
 * similarity and ts_rank_cd, which live on unrelated scales. k dampens the
 * advantage of the very top ranks; 60 is the value from the original paper.
 */
export function reciprocalRankFusion<T>(
  lists: readonly RankedList<T>[],
  getId: (item: T) => string,
  k = 60,
): FusedItem<T>[] {
  const fused = new Map<string, FusedItem<T>>();

  for (const list of lists) {
    list.items.forEach((item, index) => {
      const id = getId(item);
      const entry = fused.get(id) ?? { id, item, score: 0, ranks: {} };
      if (entry.ranks[list.name] !== undefined) return; // duplicate within one list
      const rank = index + 1;
      entry.ranks[list.name] = rank;
      entry.score += 1 / (k + rank);
      fused.set(id, entry);
    });
  }

  const bestRank = (entry: FusedItem<T>) => Math.min(...Object.values(entry.ranks));
  return [...fused.values()].sort(
    (a, b) => b.score - a.score || bestRank(a) - bestRank(b) || a.id.localeCompare(b.id),
  );
}
