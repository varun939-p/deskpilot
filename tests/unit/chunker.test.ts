import { describe, expect, it } from "vitest";
import { estimateTokens, overlapTail, parseDocument } from "@/lib/ingest/chunker";
import { parseFrontmatter } from "@/lib/ingest/frontmatter";
import { parseBlocks } from "@/lib/ingest/markdown-blocks";

const small = { minTokens: 40, maxTokens: 80, overlapTokens: 20 };
const sentence = (n: number) => `Sentence number ${n} explains one detail of the policy.`;
const paragraph = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => sentence(from + i)).join(" ");

describe("parseFrontmatter", () => {
  it("reads flat key/value pairs and strips quotes", () => {
    const { data, body } = parseFrontmatter(
      `---\ntitle: "Refund Policy v2.0"\nversion: 2.0\nupdated_at: 2025-04-01\n---\n# Body`,
    );
    expect(data).toEqual({ title: "Refund Policy v2.0", version: "2.0", updated_at: "2025-04-01" });
    expect(body).toBe("# Body");
  });

  it("returns the input untouched without frontmatter", () => {
    expect(parseFrontmatter("# Hello").body).toBe("# Hello");
  });
});

describe("parseBlocks", () => {
  it("treats a fenced code block containing '#' lines as one code block, not headings", () => {
    const blocks = parseBlocks("```python\n# not a heading\nprint('hi')\n```\n\n## Real heading");
    expect(blocks.map((b) => b.kind)).toEqual(["code", "heading"]);
  });

  it("groups consecutive table rows and strips heading anchors", () => {
    const blocks = parseBlocks("## Fees { #fees }\n\n| a | b |\n|---|---|\n| 1 | 2 |");
    expect(blocks[0]).toMatchObject({ kind: "heading", text: "Fees" });
    expect(blocks[1]).toMatchObject({ kind: "table" });
    expect(blocks[1]?.raw.split("\n")).toHaveLength(3);
  });
});

describe("parseDocument / chunking", () => {
  it("keeps the full heading path on every chunk", () => {
    const md = [
      "---\ntitle: Payments\n---",
      "# Payments",
      "## Refunds",
      "### Timelines",
      paragraph(1, 3),
    ].join("\n\n");
    const { chunks, title } = parseDocument(md, "fallback", small);
    expect(title).toBe("Payments");
    expect(chunks).toHaveLength(1);
    expect(chunks[0]?.headingPath).toBe("Payments > Refunds > Timelines");
  });

  it("never splits a code block, even one larger than maxTokens", () => {
    const code = ["```python", ...Array.from({ length: 60 }, (_, i) => `x_${i} = ${i}`), "```"].join(
      "\n",
    );
    expect(estimateTokens(code)).toBeGreaterThan(small.maxTokens);
    const md = ["# Guide", "## Setup", paragraph(1, 4), code, paragraph(10, 4)].join("\n\n");
    const { chunks } = parseDocument(md, "Guide", small);

    const withCode = chunks.filter((c) => c.content.includes("```"));
    expect(withCode).toHaveLength(1);
    expect(withCode[0]?.content).toContain(code);
    for (const chunk of chunks) {
      expect((chunk.content.match(/```/g) ?? []).length % 2).toBe(0);
    }
  });

  it("never splits a table", () => {
    const table = [
      "| Asset | Minimum |",
      "|---|---|",
      ...Array.from({ length: 30 }, (_, i) => `| COIN${i} | ${i} |`),
    ].join("\n");
    const md = ["# Fees", "## Crypto", paragraph(1, 3), table].join("\n\n");
    const { chunks } = parseDocument(md, "Fees", small);
    expect(chunks.filter((c) => c.content.includes(table))).toHaveLength(1);
  });

  it("merges small sibling sections under their common parent path", () => {
    const md = ["# KYC", "## Levels", sentence(1), "## Documents", sentence(2)].join("\n\n");
    const { chunks } = parseDocument(md, "KYC", small);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]?.headingPath).toBe("KYC");
    expect(chunks[0]?.content).toContain("## Levels");
    expect(chunks[0]?.content).toContain("## Documents");
  });

  it("starts a new chunk at a section boundary once minTokens is reached", () => {
    const md = ["# KYC", "## Levels", paragraph(1, 4), "## Documents", paragraph(20, 4)].join("\n\n");
    const { chunks } = parseDocument(md, "KYC", small);
    expect(chunks.map((c) => c.headingPath)).toEqual(["KYC > Levels", "KYC > Documents"]);
  });

  it("carries sentence-level overlap when a long section is split", () => {
    const md = ["# Policy", "## Rules", paragraph(1, 4), paragraph(10, 4)].join("\n\n");
    const { chunks } = parseDocument(md, "Policy", small);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[1]?.content.startsWith(sentence(4))).toBe(true);
    for (const chunk of chunks) expect(chunk.tokenCount).toBeLessThanOrEqual(small.maxTokens);
  });

  it("uses the H1 as title when there is no frontmatter", () => {
    expect(parseDocument("# First Steps { #first-steps }\n\nHello.", "x").title).toBe("First Steps");
  });
});

describe("overlapTail", () => {
  it("returns whole trailing sentences within the budget", () => {
    expect(overlapTail("One. Two. Three.", 4)).toBe("Three.");
  });

  it("returns empty when the whole text would be duplicated", () => {
    expect(overlapTail("Only one sentence.", 100)).toBe("");
  });
});
