import type { ChatEvent } from "@/lib/chat/protocol";
import { runChat } from "@/lib/chat/run-chat";
import { errorSummary, log } from "@/lib/log";
import { checkRateLimit, clientIp } from "@/lib/security/rate-limit";
import { chatRequestSchema } from "@/lib/security/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(request: Request): Promise<Response> {
  const requestId = crypto.randomUUID();

  const limit = await checkRateLimit(clientIp(request.headers));
  if (!limit.allowed) {
    const retryAfter = Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000));
    log.warn("rate_limited", { requestId, backend: limit.backend });
    return json({ error: "Too many requests. Please wait a moment and try again." }, 429, {
      "Retry-After": String(retryAfter),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      {
        error: "Invalid request.",
        issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      400,
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // Client went away; nothing left to deliver to.
        }
      };
      try {
        await runChat(parsed.data, { requestId, abortSignal: request.signal, send });
      } catch (error) {
        // Full detail stays in server logs; the client gets a generic message.
        log.error("chat_failed", { requestId, tenantId: parsed.data.tenantId, error: errorSummary(error) });
        send({ type: "error", message: "Something went wrong while answering. Please try again." });
      } finally {
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Request-Id": requestId,
    },
  });
}
