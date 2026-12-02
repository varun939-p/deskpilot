import { createHash, timingSafeEqual } from "node:crypto";
import { env, type Env } from "@/lib/env";

export type AdminAccess = "ok" | "disabled" | "unauthorized";

/** Admin routes are off in production unless explicitly enabled. */
export function adminRoutesEnabled(config: Pick<Env, "NODE_ENV" | "ADMIN_ROUTES_ENABLED">): boolean {
  return config.NODE_ENV !== "production" || config.ADMIN_ROUTES_ENABLED === "true";
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Checks `Authorization: Bearer <ADMIN_TOKEN>`. Hashing both sides gives
 * equal-length buffers, so timingSafeEqual leaks neither content nor length.
 */
export function checkAdminAccess(
  authorization: string | null,
  config: Pick<Env, "NODE_ENV" | "ADMIN_ROUTES_ENABLED" | "ADMIN_TOKEN"> = env(),
): AdminAccess {
  if (!adminRoutesEnabled(config) || !config.ADMIN_TOKEN) return "disabled";
  const token = /^Bearer\s+(\S+)$/.exec(authorization ?? "")?.[1];
  if (!token) return "unauthorized";
  return timingSafeEqual(digest(token), digest(config.ADMIN_TOKEN)) ? "ok" : "unauthorized";
}
