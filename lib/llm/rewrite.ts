import { generateText } from "ai";
import { CHAT_LIMITS, MAX_RETRIES, TIMEOUTS } from "@/lib/config";
import { env } from "@/lib/env";
import { errorSummary, log } from "@/lib/log";
import { groq } from "@/lib/providers";
import type { ChatHistoryMessage } from "@/lib/security/validation";
import { REWRITE_SYSTEM_PROMPT, rewriteUserPrompt } from "./prompts";

export interface RewriteResult {
  query: string;
  rewritten: boolean;
  ms: number;
}

/**
 * Turns a follow-up ("what about for Min-KYC?") into a standalone query using a
 * small, fast model. Skipped when there is no history; on any failure we fall
 * back to the raw message rather than failing the request.
 */
export async function rewriteQuery(
  message: string,
  history: readonly ChatHistoryMessage[],
): Promise<RewriteResult> {
  if (history.length === 0) return { query: message, rewritten: false, ms: 0 };

  const start = performance.now();
  try {
    const { text } = await generateText({
      model: groq()(env().GROQ_FAST_MODEL),
      instructions: REWRITE_SYSTEM_PROMPT,
      prompt: rewriteUserPrompt(message, history),
      temperature: 0,
      maxOutputTokens: 600,
      maxRetries: MAX_RETRIES.rewrite,
      timeout: TIMEOUTS.rewriteMs,
      providerOptions: { groq: { reasoningEffort: "low" } },
    });
    const query = text
      .trim()
      .replace(/^["'`]+|["'`]+$/g, "")
      .slice(0, CHAT_LIMITS.messageMaxChars);
    return {
      query: query || message,
      rewritten: Boolean(query) && query !== message,
      ms: Math.round(performance.now() - start),
    };
  } catch (error) {
    log.warn("rewrite_failed", { error: errorSummary(error) });
    return { query: message, rewritten: false, ms: Math.round(performance.now() - start) };
  }
}
