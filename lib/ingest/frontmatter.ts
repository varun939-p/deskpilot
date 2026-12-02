export interface Frontmatter {
  data: Record<string, string>;
  body: string;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const KEY_VALUE = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/;

/** Parses flat `key: value` YAML frontmatter — all our docs need. */
export function parseFrontmatter(markdown: string): Frontmatter {
  const match = FRONTMATTER.exec(markdown);
  if (!match) return { data: {}, body: markdown };

  const data: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const kv = KEY_VALUE.exec(line);
    if (kv?.[1] && kv[2] !== undefined) {
      data[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  return { data, body: markdown.slice(match[0].length) };
}
