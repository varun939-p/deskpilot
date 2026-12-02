import { streamText } from "ai";
import { MAX_RETRIES, TIMEOUTS } from "@/lib/config";
import { env } from "@/lib/env";
import { groq } from "@/lib/providers";
import type { ChunkRecord } from "@/lib/retrieval/types";
import { answerSystemPrompt, answerUserPrompt } from "./prompts";

export interface AnswerInput {
  question: string;
  chunks: readonly ChunkRecord[];
  tenantName: string;
  abortSignal?: AbortSignal;
}

/** Streams a grounded, cited answer. Low temperature: we want faithful, not creative. */
export function streamAnswer({ question, chunks, tenantName, abortSignal }: AnswerInput) {
  return streamText({
    model: groq()(env().GROQ_MODEL),
    instructions: answerSystemPrompt(tenantName),
    prompt: answerUserPrompt(question, chunks),
    temperature: 0.1,
    maxOutputTokens: 1_200,
    maxRetries: MAX_RETRIES.answer,
    timeout: { totalMs: TIMEOUTS.answerTotalMs, firstChunkMs: TIMEOUTS.answerFirstChunkMs },
    abortSignal,
    providerOptions: { groq: { reasoningEffort: "low" } },
  });
}
