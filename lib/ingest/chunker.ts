import { CHUNKING } from "@/lib/config";
import { parseFrontmatter } from "./frontmatter";
import { parseBlocks, type Block } from "./markdown-blocks";

export interface ChunkOptions {
  minTokens: number;
  maxTokens: number;
  overlapTokens: number;
}

export interface ChunkDraft {
  headingPath: string;
  content: string;
  tokenCount: number;
}

export interface ParsedDocument {
  title: string;
  version: string | null;
  updatedAt: string | null;
  chunks: ChunkDraft[];
}

/**
 * ~4 characters per token for English prose. A heuristic is enough here:
 * chunk sizes are soft targets, and we never rely on it for provider limits.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** A piece of a section the packer can place: one block (or a slice of one). */
interface Unit {
  raw: string;
  tokens: number;
  path: string[];
  /** First unit of a heading section — a natural place to end a chunk. */
  startsSection: boolean;
  /** Prose can donate trailing sentences as overlap; code/tables cannot. */
  prose: boolean;
}

const SENTENCE_BOUNDARY = /(?<=[.!?])\s+/;
const PATH_SEPARATOR = " > ";

export function parseDocument(
  markdown: string,
  fallbackTitle: string,
  options: ChunkOptions = CHUNKING,
): ParsedDocument {
  const { data, body } = parseFrontmatter(markdown);
  const blocks = parseBlocks(body);
  const firstH1 = blocks.find((b) => b.kind === "heading" && b.level === 1);
  const title =
    data.title ?? (firstH1?.kind === "heading" ? firstH1.text : undefined) ?? fallbackTitle;

  return {
    title,
    version: data.version ?? null,
    updatedAt: /^\d{4}-\d{2}-\d{2}$/.test(data.updated_at ?? "") ? (data.updated_at ?? null) : null,
    chunks: chunkBlocks(blocks, title, options),
  };
}

export function chunkBlocks(blocks: Block[], title: string, options: ChunkOptions): ChunkDraft[] {
  const units = splitOversizedProse(toUnits(blocks, title), options.maxTokens);
  return packUnits(units, options);
}

/**
 * Walks blocks tracking the heading stack, so every unit knows its path
 * (Title > Section > Subsection). A heading is glued to the block after it so a
 * chunk never ends on a dangling heading. H1 is the title, not content.
 */
function toUnits(blocks: Block[], title: string): Unit[] {
  const units: Unit[] = [];
  const stack: { level: number; text: string }[] = [];
  let pendingHeading: string | null = null;

  const currentPath = () => [title, ...stack.map((h) => h.text)];

  for (const block of blocks) {
    if (block.kind === "heading") {
      if (block.level === 1) {
        stack.length = 0;
        pendingHeading = null;
        continue;
      }
      while (stack.length > 0 && (stack[stack.length - 1]?.level ?? 0) >= block.level) stack.pop();
      stack.push({ level: block.level, text: block.text });
      pendingHeading = pendingHeading ? `${pendingHeading}\n\n${block.raw}` : block.raw;
      continue;
    }

    const raw = pendingHeading ? `${pendingHeading}\n\n${block.raw}` : block.raw;
    units.push({
      raw,
      tokens: estimateTokens(raw),
      path: currentPath(),
      startsSection: pendingHeading !== null,
      prose: block.kind === "text",
    });
    pendingHeading = null;
  }

  if (pendingHeading) {
    units.push({
      raw: pendingHeading,
      tokens: estimateTokens(pendingHeading),
      path: currentPath(),
      startsSection: true,
      prose: true,
    });
  }
  return units;
}

/** Splits prose units larger than maxTokens at sentence (then word) boundaries. */
function splitOversizedProse(units: Unit[], maxTokens: number): Unit[] {
  return units.flatMap((unit) => {
    if (!unit.prose || unit.tokens <= maxTokens) return [unit];
    return packPieces(splitToPieces(unit.raw, maxTokens), maxTokens).map((raw, index) => ({
      ...unit,
      raw,
      tokens: estimateTokens(raw),
      startsSection: unit.startsSection && index === 0,
    }));
  });
}

function splitToPieces(text: string, maxTokens: number): string[] {
  return text.split(SENTENCE_BOUNDARY).flatMap((sentence) => {
    if (estimateTokens(sentence) <= maxTokens) return [sentence];
    const words = sentence.split(/\s+/);
    const wordsPerPiece = Math.max(1, Math.floor((maxTokens * 4) / 6));
    const pieces: string[] = [];
    for (let i = 0; i < words.length; i += wordsPerPiece) {
      pieces.push(words.slice(i, i + wordsPerPiece).join(" "));
    }
    return pieces;
  });
}

function packPieces(pieces: string[], maxTokens: number): string[] {
  const packed: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const candidate = current ? `${current} ${piece}` : piece;
    if (current && estimateTokens(candidate) > maxTokens) {
      packed.push(current);
      current = piece;
    } else {
      current = candidate;
    }
  }
  if (current) packed.push(current);
  return packed;
}

/** Trailing whole sentences of `text` totalling at most `maxTokens`. */
export function overlapTail(text: string, maxTokens: number): string {
  const sentences = text.split(SENTENCE_BOUNDARY);
  const tail: string[] = [];
  let tokens = 0;
  for (let i = sentences.length - 1; i >= 0; i--) {
    const sentence = sentences[i] ?? "";
    const next = tokens + estimateTokens(sentence) + 1;
    if (next > maxTokens) break;
    tail.unshift(sentence);
    tokens = next;
  }
  // Overlapping the entire unit would just duplicate it.
  return tail.length === sentences.length ? "" : tail.join(" ");
}

function commonPrefix(paths: string[][]): string[] {
  const [first, ...rest] = paths;
  if (!first) return [];
  let length = first.length;
  for (const path of rest) {
    let i = 0;
    while (i < length && path[i] === first[i]) i++;
    length = i;
  }
  return first.slice(0, length);
}

/**
 * Greedy packing:
 *  - start a new chunk at a section boundary once the current one has reached
 *    minTokens (small sibling sections merge; big ones stand alone);
 *  - start a new chunk whenever the next unit would exceed maxTokens;
 *  - when that split happens mid-section, carry the last sentences of prose
 *    forward as overlap so a thought isn't cut without context.
 * The chunk's heading path is the deepest heading containing all its units.
 */
function packUnits(units: Unit[], options: ChunkOptions): ChunkDraft[] {
  const chunks: ChunkDraft[] = [];
  let current: Unit[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (current.length === 0) return;
    const content = current.map((u) => u.raw).join("\n\n");
    chunks.push({
      headingPath: commonPrefix(current.map((u) => u.path)).join(PATH_SEPARATOR),
      content,
      tokenCount: estimateTokens(content),
    });
    current = [];
    currentTokens = 0;
  };

  for (const unit of units) {
    const overflows = currentTokens + unit.tokens > options.maxTokens;
    const sectionBreak = unit.startsSection && currentTokens >= options.minTokens;

    if (current.length > 0 && (overflows || sectionBreak)) {
      const last = current[current.length - 1];
      flush();
      if (overflows && !unit.startsSection && last?.prose) {
        const tail = overlapTail(last.raw, options.overlapTokens);
        const tailTokens = estimateTokens(tail);
        if (tail && tailTokens + unit.tokens <= options.maxTokens) {
          current.push({ ...last, raw: tail, tokens: tailTokens, startsSection: false });
          currentTokens = tailTokens;
        }
      }
    }

    current.push(unit);
    currentTokens += unit.tokens;
  }

  flush();
  return chunks;
}
