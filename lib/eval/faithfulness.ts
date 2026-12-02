import { generateText, Output } from "ai";
import { z } from "zod";
import { env } from "@/lib/env";
import { buildContext } from "@/lib/llm/prompts";
import { groq } from "@/lib/providers";
import type { ChunkRecord } from "@/lib/retrieval/types";

const verdictSchema = z.object({
  claims: z.array(
    z.object({
      claim: z.string(),
      supported: z.boolean(),
    }),
  ),
});

export type ClaimVerdict = z.infer<typeof verdictSchema>["claims"][number];

const JUDGE_INSTRUCTIONS = `You grade whether an ANSWER is faithful to the SOURCES it was generated from.
1. Split the answer into atomic factual claims. Ignore citation markers like [1], greetings, and statements that the docs don't cover something.
2. For each claim, set supported=true only if the SOURCES state it or directly imply it. Numbers, amounts, timelines and error codes must match exactly.
3. Judge only against the SOURCES, never against your own knowledge.
Return every claim.`;

/**
 * LLM-as-judge faithfulness: share of answer claims supported by the
 * retrieved context. Uses a different (smaller) model than the answerer —
 * cheaper, and a separate Groq rate-limit bucket.
 */
export async function judgeFaithfulness(
  answer: string,
  chunks: readonly ChunkRecord[],
): Promise<{ claims: ClaimVerdict[]; score: number | null; judgeModel: string }> {
  const judgeModel = env().GROQ_FAST_MODEL;
  const { output } = await generateText({
    model: groq()(judgeModel),
    instructions: JUDGE_INSTRUCTIONS,
    prompt: `<sources>\n${buildContext(chunks)}\n</sources>\n\n<answer>\n${answer}\n</answer>`,
    output: Output.object({ schema: verdictSchema }),
    temperature: 0,
    maxRetries: 6,
    providerOptions: { groq: { reasoningEffort: "medium" } },
  });
  const claims = output.claims;
  const score = claims.length === 0 ? null : claims.filter((c) => c.supported).length / claims.length;
  return { claims, score, judgeModel };
}
