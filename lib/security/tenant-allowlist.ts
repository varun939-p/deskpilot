import { TENANT_IDS, type TenantId } from "@/lib/tenants";

const ALLOWED = new Set<string>(TENANT_IDS);

/**
 * Server-side tenant allowlist. A Set lookup (not `in`/property access) so
 * prototype keys like "__proto__" or "toString" can never pass.
 */
export function isAllowedTenant(value: unknown): value is TenantId {
  return typeof value === "string" && ALLOWED.has(value);
}
