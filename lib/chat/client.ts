import type { ChatHistoryMessage } from "@/lib/security/validation";
import type { TenantId } from "@/lib/tenants";
import type { ChatEvent } from "./protocol";

export class ChatRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds: number | null,
  ) {
    super(message);
    this.name = "ChatRequestError";
  }
}

interface ChatBody {
  tenantId: TenantId;
  message: string;
  history: ChatHistoryMessage[];
}

/** POSTs a question and invokes `onEvent` for each NDJSON line as it arrives. */
export async function streamChat(
  body: ChatBody,
  onEvent: (event: ChatEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok || !response.body) {
    let message = "DeskPilot couldn't process that question.";
    try {
      const data: unknown = await response.json();
      if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
        message = data.error;
      }
    } catch {
      // non-JSON error body
    }
    const retryAfter = Number(response.headers.get("Retry-After"));
    throw new ChatRequestError(message, response.status, Number.isFinite(retryAfter) ? retryAfter : null);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) onEvent(JSON.parse(line) as ChatEvent);
      newline = buffer.indexOf("\n");
    }
  }
  if (buffer.trim()) onEvent(JSON.parse(buffer) as ChatEvent);
}
