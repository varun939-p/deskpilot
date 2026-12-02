import { describe, expect, it } from "vitest";
import { checkAdminAccess } from "@/lib/security/admin-auth";

const token = "a".repeat(48);
const dev = { NODE_ENV: "development", ADMIN_ROUTES_ENABLED: undefined, ADMIN_TOKEN: token };
const prod = { ...dev, NODE_ENV: "production" };

describe("checkAdminAccess", () => {
  it("accepts the correct bearer token outside production", () => {
    expect(checkAdminAccess(`Bearer ${token}`, dev)).toBe("ok");
  });

  it("rejects wrong, missing or malformed credentials", () => {
    expect(checkAdminAccess("Bearer nope", dev)).toBe("unauthorized");
    expect(checkAdminAccess(null, dev)).toBe("unauthorized");
    expect(checkAdminAccess(token, dev)).toBe("unauthorized");
    expect(checkAdminAccess(`Basic ${token}`, dev)).toBe("unauthorized");
  });

  it("is disabled in production unless explicitly enabled", () => {
    expect(checkAdminAccess(`Bearer ${token}`, prod)).toBe("disabled");
    expect(checkAdminAccess(`Bearer ${token}`, { ...prod, ADMIN_ROUTES_ENABLED: "true" })).toBe("ok");
  });

  it("is disabled when no token is configured", () => {
    expect(checkAdminAccess("Bearer anything", { ...dev, ADMIN_TOKEN: undefined })).toBe("disabled");
  });
});
