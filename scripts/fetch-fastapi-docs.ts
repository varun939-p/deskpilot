import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Downloads a subset of the FastAPI tutorial docs (MIT licensed) into
 * data/fastapi, pinned to one commit, with `{* docs_src/... *}` code includes
 * inlined as fenced code blocks so the chunker sees real code.
 * Usage: npm run fetch:fastapi
 */
const REPO = "fastapi/fastapi";
const DOCS_DIR = "docs/en/docs/tutorial";
const OUT_DIR = path.join(process.cwd(), "data", "fastapi");

const FILES = [
  "first-steps.md",
  "path-params.md",
  "query-params.md",
  "query-params-str-validations.md",
  "body.md",
  "response-model.md",
  "response-status-code.md",
  "handling-errors.md",
  "dependencies/index.md",
  "security/first-steps.md",
  "middleware.md",
  "cors.md",
  "background-tasks.md",
  "request-files.md",
  "bigger-applications.md",
  "testing.md",
  "static-files.md",
];

const INCLUDE = /\{\*\s*(\S+)[^*]*\*\}/g; // {* ../../docs_src/x/tutorial001.py hl[3] *}
const LEGACY_INCLUDE = /\{!>?\s*(\S+?)\s*!\}/g; // {!> ../../docs_src/x.py !}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

async function latestCommit(): Promise<string> {
  const response = await fetch(`https://api.github.com/repos/${REPO}/commits/master`, {
    headers: { Accept: "application/vnd.github.sha" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Could not resolve master: ${response.status}`);
  return (await response.text()).trim();
}

const repoPath = (includePath: string) => includePath.replace(/^(\.\.\/)+/, "");

async function inlineIncludes(markdown: string, raw: (p: string) => string): Promise<string> {
  const paths = new Set(
    [...markdown.matchAll(INCLUDE), ...markdown.matchAll(LEGACY_INCLUDE)].map((m) => m[1] ?? ""),
  );
  const sources = new Map<string, string>();
  await Promise.all(
    [...paths].map(async (p) => {
      sources.set(p, (await fetchText(raw(repoPath(p)))).trimEnd());
    }),
  );
  return markdown
    .replace(INCLUDE, (_, p: string) => `\`\`\`python\n${sources.get(p)}\n\`\`\``)
    .replace(LEGACY_INCLUDE, (_, p: string) => sources.get(p) ?? "");
}

/** Inline HTML used for tooltips (<dfn>, <abbr>) → plain text. */
const stripInlineHtml = (markdown: string) =>
  markdown.replace(/<(dfn|abbr)\b[^>]*>([\s\S]*?)<\/\1>/g, "$2");

async function main(): Promise<void> {
  const sha = await latestCommit();
  const raw = (p: string) => `https://raw.githubusercontent.com/${REPO}/${sha}/${p}`;
  await mkdir(OUT_DIR, { recursive: true });

  for (const file of FILES) {
    const source = `${DOCS_DIR}/${file}`;
    const markdown = stripInlineHtml(await inlineIncludes(await fetchText(raw(source)), raw));
    const header = `---\nsource: https://github.com/${REPO}/blob/${sha}/${source}\nlicense: MIT\n---\n\n`;
    const out = path.join(OUT_DIR, file);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, header + markdown, "utf8");
    console.log(`saved ${file}`);
  }

  await writeFile(path.join(OUT_DIR, "LICENSE"), await fetchText(raw("LICENSE")), "utf8");
  console.log(`FastAPI docs @ ${sha.slice(0, 10)} → ${OUT_DIR}`);
}

main().catch((error: unknown) => {
  console.error("Fetch failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
