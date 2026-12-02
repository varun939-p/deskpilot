import { generateText, streamText } from "ai";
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

/** One definition of the answer call, shared by the API (streaming) and the eval. */
function answerRequest({ question, chunks, tenantName, abortSignal }: AnswerInput) {
  return {
    model: groq()(env().GROQ_MODEL),
    instructions: answerSystemPrompt(tenantName),
    prompt: answerUserPrompt(question, chunks),
    // Low temperature: we want faithful, not creative.
    temperature: 0.1,
    maxOutputTokens: 1_200,
    abortSignal,
    providerOptions: { groq: { reasoningEffort: "low" as const } },
  };
}

/** Streams a grounded, cited answer for the chat API. */
export function streamAnswer(input: AnswerInput) {
  return streamText({
    ...answerRequest(input),
    maxRetries: MAX_RETRIES.answer,
    timeout: { totalMs: TIMEOUTS.answerTotalMs, firstChunkMs: TIMEOUTS.answerFirstChunkMs },
  });
}

/** Non-streaming variant for offline evaluation (more retries for rate limits). */
export async function generateAnswer(input: AnswerInput, maxRetries = 6): Promise<string> {
  const { text } = await generateText({
    ...answerRequest(input),
    maxRetries,
    timeout: TIMEOUTS.answerTotalMs * 2,
  });
  return text;
}
