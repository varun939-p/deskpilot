import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { RATE_LIMIT } from "@/lib/config";
import { env } from "@/lib/env";
import { errorSummary, log } from "@/lib/log";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Epoch ms when the window resets. */
  resetAt: number;
  backend: "upstash" | "memory";
}

let upstash: Ratelimit | null | undefined;

function upstashLimiter(): Ratelimit | null {
  if (upstash !== undefined) return upstash;
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env();
  if (!url || !token) {
    log.warn("rate_limit_fallback", {
      reason: "UPSTASH_REDIS_REST_URL/TOKEN not set; using per-instance in-memory limiter",
    });
    upstash = null;
    return upstash;
  }
  upstash = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(RATE_LIMIT.requests, `${RATE_LIMIT.windowSeconds} s`),
    prefix: "deskpilot:chat",
  });
  return upstash;
}

/**
 * Best-effort fallback: a fixed window per IP in this instance's memory.
 * Serverless instances don't share it, so it only blunts single-client bursts.
 */
const windows = new Map<string, { count: number; startedAt: number }>();

export function memoryRateLimit(key: string, now = Date.now()): RateLimitResult {
  const windowMs = RATE_LIMIT.windowSeconds * 1000;
  if (windows.size > 10_000) {
    for (const [k, w] of windows) if (now - w.startedAt >= windowMs) windows.delete(k);
  }
  const current = windows.get(key);
  const window = current && now - current.startedAt < windowMs ? current : { count: 0, startedAt: now };
  window.count++;
  windows.set(key, window);
  return {
    allowed: window.count <= RATE_LIMIT.requests,
    remaining: Math.max(0, RATE_LIMIT.requests - window.count),
    resetAt: window.startedAt + windowMs,
    backend: "memory",
  };
}

export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = upstashLimiter();
  if (limiter) {
    try {
      const result = await limiter.limit(ip);
      return {
        allowed: result.success,
        remaining: result.remaining,
        resetAt: result.reset,
        backend: "upstash",
      };
    } catch (error) {
      log.warn("rate_limit_upstash_error", { error: errorSummary(error) });
    }
  }
  return memoryRateLimit(ip);
}

/** On Vercel, x-forwarded-for is set by the edge network, not the client. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown"
  );
}
