import { REFUSAL_MESSAGE, REFUSAL_THRESHOLD } from "@/lib/config";
import { streamAnswer } from "@/lib/llm/answer";
import { rewriteQuery } from "@/lib/llm/rewrite";
import { log } from "@/lib/log";
import { retrieve } from "@/lib/retrieval/retrieve";
import type { ChatRequest } from "@/lib/security/validation";
import { TENANTS } from "@/lib/tenants";
import { closestTitles, groundingDecision, selectContext, type ContextChunk } from "./grounding";
import type { AnswerStats, CandidateDebug, ChatEvent, Citation, DebugInfo } from "./protocol";

interface ChatContext {
  requestId: string;
  abortSignal: AbortSignal;
  send: (event: ChatEvent) => void;
}

const DEBUG_CANDIDATES = 10;

function toCitation(chunk: ContextChunk, index: number): Citation {
  return {
    id: index + 1,
    title: chunk.title,
    headingPath: chunk.headingPath,
    sourcePath: chunk.sourcePath,
    version: chunk.version,
    updatedAt: chunk.updatedAt,
    content: chunk.content,
    rerankScore: chunk.scores.rerankScore ?? null,
    redacted: chunk.redacted,
  };
}

/**
 * One chat turn: rewrite → retrieve (hybrid + rerank) → injection guard →
 * refuse-or-answer. Emits NDJSON events through `send`.
 */
export async function runChat(input: ChatRequest, ctx: ChatContext): Promise<void> {
  const started = performance.now();
  const since = (t: number) => Math.round(performance.now() - t);

  const rewrite = await rewriteQuery(input.message, input.history);
  const retrieval = await retrieve(rewrite.query, input.tenantId, "hybrid_rerank");
  const context = selectContext(retrieval.chunks);
  const decision = groundingDecision(retrieval.chunks);
  const contextIds = new Set(context.chunks.map((c) => c.id));

  const candidates: CandidateDebug[] = retrieval.chunks.slice(0, DEBUG_CANDIDATES).map((c) => ({
    title: c.title,
    headingPath: c.headingPath,
    vectorRank: c.scores.vectorRank ?? null,
    keywordRank: c.scores.keywordRank ?? null,
    rrfScore: c.scores.rrfScore ?? null,
    rerankScore: c.scores.rerankScore ?? null,
    inContext: !decision.refuse && contextIds.has(c.id),
  }));
  const debug: DebugInfo = {
    mode: retrieval.mode,
    standaloneQuery: rewrite.query,
    rewritten: rewrite.rewritten,
    embeddingCached: retrieval.embeddingCached,
    rerankFailed: retrieval.rerankFailed,
    topScore: decision.topScore,
    threshold: REFUSAL_THRESHOLD,
    refused: decision.refuse,
    redactedPassages: context.redactedPassages,
    timings: { ...retrieval.timings, rewriteMs: rewrite.ms },
    candidates,
  };

  ctx.send({
    type: "meta",
    requestId: ctx.requestId,
    citations: decision.refuse ? [] : context.chunks.map(toCitation),
    debug,
  });

  const stats: AnswerStats = {
    firstTokenMs: null,
    answerMs: 0,
    totalMs: 0,
    inputTokens: null,
    outputTokens: null,
  };

  if (decision.refuse) {
    ctx.send({ type: "refusal", message: REFUSAL_MESSAGE, suggestions: closestTitles(retrieval.chunks) });
  } else {
    const answerStart = performance.now();
    const result = streamAnswer({
      question: rewrite.query,
      chunks: context.chunks,
      tenantName: TENANTS[input.tenantId].name,
      abortSignal: ctx.abortSignal,
    });
    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        stats.firstTokenMs ??= since(answerStart);
        ctx.send({ type: "text", delta: part.text });
      } else if (part.type === "error") {
        throw part.error;
      } else if (part.type === "finish") {
        stats.inputTokens = part.totalUsage.inputTokens ?? null;
        stats.outputTokens = part.totalUsage.outputTokens ?? null;
      }
    }
    stats.answerMs = since(answerStart);
  }

  stats.totalMs = since(started);
  ctx.send({ type: "done", stats });

  // Lengths, scores and timings only — never the user's message text.
  log.info("chat_completed", {
    requestId: ctx.requestId,
    tenantId: input.tenantId,
    messageChars: input.message.length,
    historyMessages: input.history.length,
    rewritten: rewrite.rewritten,
    refused: decision.refuse,
    topScore: decision.topScore,
    rerankFailed: retrieval.rerankFailed,
    embeddingCached: retrieval.embeddingCached,
    redactedPassages: context.redactedPassages,
    timings: debug.timings,
    ...stats,
  });
}
