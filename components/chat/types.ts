import type { AnswerStats, Citation, DebugInfo } from "@/lib/chat/protocol";

export interface UserTurn {
  id: string;
  role: "user";
  text: string;
}

export interface AssistantTurn {
  id: string;
  role: "assistant";
  question: string;
  status: "searching" | "answering" | "done" | "error" | "stopped";
  text: string;
  citations: Citation[];
  debug?: DebugInfo;
  refusal?: { message: string; suggestions: string[] };
  stats?: AnswerStats;
  error?: string;
}

export type Turn = UserTurn | AssistantTurn;
