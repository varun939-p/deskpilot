"use client";

import { useEffect, useRef, useState } from "react";
import { ChatRequestError, streamChat } from "@/lib/chat/client";
import type { ChatEvent } from "@/lib/chat/protocol";
import { CHAT_LIMITS } from "@/lib/config";
import type { ChatHistoryMessage } from "@/lib/security/validation";
import { TENANT_IDS, TENANTS, type TenantId } from "@/lib/tenants";
import { AssistantMessage } from "./assistant-message";
import { Composer } from "./composer";
import { EmptyState } from "./empty-state";
import type { AssistantTurn, Turn } from "./types";

/** Last completed exchanges, trimmed to the API's limits. */
function buildHistory(turns: Turn[]): ChatHistoryMessage[] {
  const messages: ChatHistoryMessage[] = [];
  for (let i = 0; i + 1 < turns.length; i += 2) {
    const user = turns[i];
    const assistant = turns[i + 1];
    if (user?.role !== "user" || assistant?.role !== "assistant" || assistant.status !== "done") continue;
    const answer = assistant.refusal?.message ?? assistant.text;
    if (!answer) continue;
    messages.push({ role: "user", content: user.text });
    messages.push({ role: "assistant", content: answer.slice(0, CHAT_LIMITS.historyMessageMaxChars) });
  }
  return messages.slice(-CHAT_LIMITS.historyMaxMessages);
}

function describeError(error: unknown): string {
  if (error instanceof ChatRequestError) {
    if (error.status === 429 && error.retryAfterSeconds) {
      return `${error.message} You can ask again in ${error.retryAfterSeconds} s.`;
    }
    return error.message;
  }
  return "DeskPilot couldn't be reached. Check your connection and ask again.";
}

function applyEvent(turn: AssistantTurn, event: ChatEvent): AssistantTurn {
  switch (event.type) {
    case "meta":
      return { ...turn, status: "answering", citations: event.citations, debug: event.debug };
    case "text":
      return { ...turn, text: turn.text + event.delta };
    case "refusal":
      return { ...turn, refusal: { message: event.message, suggestions: event.suggestions } };
    case "done":
      return turn.status === "error" ? turn : { ...turn, status: "done", stats: event.stats };
    case "error":
      return { ...turn, status: "error", error: event.message };
  }
}

export function ChatApp() {
  const [tenantId, setTenantId] = useState<TenantId>("novapay");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length]);

  const updateAssistant = (id: string, update: (turn: AssistantTurn) => AssistantTurn) =>
    setTurns((current) => current.map((t) => (t.id === id && t.role === "assistant" ? update(t) : t)));

  const ask = async (question: string) => {
    if (busy) return;
    const history = buildHistory(turns);
    const assistantId = crypto.randomUUID();
    setTurns((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: question },
      { id: assistantId, role: "assistant", question, status: "searching", text: "", citations: [] },
    ]);
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(
        { tenantId, message: question, history },
        (event) => updateAssistant(assistantId, (turn) => applyEvent(turn, event)),
        controller.signal,
      );
    } catch (error) {
      updateAssistant(assistantId, (turn) =>
        controller.signal.aborted
          ? { ...turn, status: "stopped" }
          : { ...turn, status: "error", error: describeError(error) },
      );
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const switchTenant = (next: TenantId) => {
    if (next === tenantId) return;
    abortRef.current?.abort();
    setTurns([]);
    setTenantId(next);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <p className="text-lg font-semibold tracking-tight">DeskPilot</p>
          <div role="radiogroup" aria-label="Knowledge base" className="flex rounded-lg bg-canvas p-1">
            {TENANT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={tenantId === id}
                onClick={() => switchTenant(id)}
                className={`rounded-md px-3 py-1 text-sm font-medium ${
                  tenantId === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {TENANTS[id].name}
              </button>
            ))}
          </div>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              role="switch"
              checked={showDetails}
              onChange={(e) => setShowDetails(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-verified)]"
            />
            Retrieval details
          </label>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-36">
        {turns.length === 0 ? (
          <EmptyState tenantId={tenantId} onAsk={ask} />
        ) : (
          <div className="space-y-6 pt-6">
            {turns.map((turn) =>
              turn.role === "user" ? (
                <p
                  key={turn.id}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl bg-ink px-4 py-2.5 whitespace-pre-wrap text-white"
                >
                  {turn.text}
                </p>
              ) : (
                <AssistantMessage key={turn.id} turn={turn} showDetails={showDetails} onRetry={ask} />
              ),
            )}
          </div>
        )}
        <div ref={endRef} />
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 backdrop-blur">
        <Composer
          placeholder={`Ask about ${TENANTS[tenantId].name}…`}
          busy={busy}
          onSubmit={ask}
          onStop={() => abortRef.current?.abort()}
        />
        <p className="mx-auto max-w-3xl px-4 pb-2 text-xs text-muted">
          Answers can be wrong. Open a cited source to check it.
        </p>
      </div>
    </div>
  );
}
