import { z } from "zod";
import { CHAT_LIMITS } from "@/lib/config";
import { TENANT_IDS } from "@/lib/tenants";

export const chatHistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(CHAT_LIMITS.historyMessageMaxChars),
});

/**
 * POST /api/chat body. `.strict()` rejects unknown keys, so clients cannot
 * smuggle extra knobs (a mode, a system prompt, another tenant's filter…).
 */
export const chatRequestSchema = z
  .object({
    tenantId: z.enum(TENANT_IDS),
    message: z
      .string()
      .trim()
      .min(1, "Message is empty")
      .max(CHAT_LIMITS.messageMaxChars, `Message must be at most ${CHAT_LIMITS.messageMaxChars} characters`),
    history: z.array(chatHistoryMessageSchema).max(CHAT_LIMITS.historyMaxMessages).default([]),
  })
  .strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatHistoryMessage = z.infer<typeof chatHistoryMessageSchema>;
