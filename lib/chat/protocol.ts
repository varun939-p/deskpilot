import type { RetrievalMode, StageTimings } from "@/lib/retrieval/types";

/**
 * NDJSON event stream between /api/chat and the browser: one JSON object per
 * line. `meta` (citations + debug) arrives before the first answer token, so
 * the UI can render sources while the answer is still streaming.
 */

export interface Citation {
  id: number;
  title: string;
  headingPath: string;
  sourcePath: string;
  version: string | null;
  updatedAt: string | null;
  content: string;
  rerankScore: number | null;
  redacted: boolean;
}

export interface CandidateDebug {
  title: string;
  headingPath: string;
  vectorRank: number | null;
  keywordRank: number | null;
  rrfScore: number | null;
  rerankScore: number | null;
  inContext: boolean;
}

export interface DebugInfo {
  mode: RetrievalMode;
  standaloneQuery: string;
  rewritten: boolean;
  embeddingCached: boolean;
  rerankFailed: boolean;
  topScore: number | null;
  threshold: number;
  refused: boolean;
  redactedPassages: number;
  timings: StageTimings & { rewriteMs: number };
  candidates: CandidateDebug[];
}

export interface AnswerStats {
  firstTokenMs: number | null;
  answerMs: number;
  totalMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
}

export type ChatEvent =
  | { type: "meta"; requestId: string; citations: Citation[]; debug: DebugInfo }
  | { type: "text"; delta: string }
  | { type: "refusal"; message: string; suggestions: string[] }
  | { type: "done"; stats: AnswerStats }
  | { type: "error"; message: string };
