/**
 * Citation helpers shared by the UI and the eval. gpt-oss models sometimes
 * fall back to their native 【2†L9-L12】 marker despite the prompt; we
 * normalise those (and "[1, 2]") to the canonical [1][2] form.
 */
export function normalizeCitations(text: string): string {
  return text
    .replace(/【(\d+)(?:†[^】]*)?】/g, "[$1]")
    .replace(/\[(\d+(?:\s*,\s*\d+)+)\]/g, (_, ids: string) =>
      ids
        .split(",")
        .map((id) => `[${id.trim()}]`)
        .join(""),
    );
}

/** Source ids cited in an answer, in first-appearance order, deduplicated. */
export function citedIds(text: string): number[] {
  const ids = [...normalizeCitations(text).matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  return [...new Set(ids)];
}
