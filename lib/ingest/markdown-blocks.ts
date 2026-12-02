/**
 * Splits markdown into structural blocks. Code fences, tables and admonitions
 * are atomic: the chunker may move them between chunks but never cuts them.
 */
export type Block =
  | { kind: "heading"; level: number; text: string; raw: string }
  | { kind: "code" | "table" | "admonition" | "text"; raw: string };

const FENCE_OPEN = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const TABLE_ROW = /^\s*\|/;
/** FastAPI docs use `/// note` … `///` (and `//// tab` …) blocks. */
const ADMONITION_OPEN = /^(\/{3,})\s*\S/;

/** Heading text as shown in a heading path: no `{ #anchor }`, no inline marks. */
export function cleanHeading(text: string): string {
  return text
    .replace(/\s*\{\s*#[\w-]+\s*\}\s*$/, "")
    .replace(/[`*]/g, "")
    .trim();
}

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: "text", raw: paragraph.join("\n") });
      paragraph = [];
    }
  };

  /** Consumes lines from `start` through the first line matching `isClose`. */
  const consumeUntil = (start: number, isClose: (line: string) => boolean): number => {
    let end = start + 1;
    while (end < lines.length && !isClose(lines[end] ?? "")) end++;
    return Math.min(end, lines.length - 1);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";

    const fence = FENCE_OPEN.exec(line)?.[1];
    if (fence) {
      flushParagraph();
      const close = new RegExp(`^\\s{0,3}${fence[0]}{${fence.length},}\\s*$`);
      const end = consumeUntil(i, (l) => close.test(l));
      blocks.push({ kind: "code", raw: lines.slice(i, end + 1).join("\n") });
      i = end;
      continue;
    }

    const admonition = ADMONITION_OPEN.exec(line)?.[1];
    if (admonition) {
      flushParagraph();
      const close = new RegExp(`^${admonition}\\s*$`);
      const end = consumeUntil(i, (l) => close.test(l));
      blocks.push({ kind: "admonition", raw: lines.slice(i, end + 1).join("\n") });
      i = end;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading?.[1] && heading[2]) {
      flushParagraph();
      blocks.push({
        kind: "heading",
        level: heading[1].length,
        text: cleanHeading(heading[2]),
        raw: line.trim(),
      });
      continue;
    }

    if (TABLE_ROW.test(line)) {
      flushParagraph();
      let end = i;
      while (end + 1 < lines.length && TABLE_ROW.test(lines[end + 1] ?? "")) end++;
      blocks.push({ kind: "table", raw: lines.slice(i, end + 1).join("\n") });
      i = end;
      continue;
    }

    if (line.trim() === "") flushParagraph();
    else paragraph.push(line);
  }

  flushParagraph();
  return blocks;
}
