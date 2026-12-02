/**
 * Tenant registry — the single server-side allowlist of knowledge bases.
 * Safe to import from client components: contains no secrets.
 */
export interface TenantConfig {
  name: string;
  tagline: string;
  starterQuestions: readonly string[];
}

export const TENANTS = {
  novapay: {
    name: "NovaPay",
    tagline: "Fintech wallet help center (fictional sample data)",
    starterQuestions: [
      "What does ERR_KYC_104 mean and how do I fix it?",
      "How long does a refund take to reach my bank account?",
      "Why can't I withdraw crypto after changing my password?",
      "Is there a fee for topping up with a credit card?",
    ],
  },
  fastapi: {
    name: "FastAPI",
    tagline: "FastAPI documentation (MIT licensed)",
    starterQuestions: [
      "How do I declare an optional query parameter?",
      "How do I return a 404 error with HTTPException?",
      "How does dependency injection with Depends work?",
      "How do I enable CORS for my frontend?",
    ],
  },
} as const satisfies Record<string, TenantConfig>;

export type TenantId = keyof typeof TENANTS;

export const TENANT_IDS = Object.keys(TENANTS) as [TenantId, ...TenantId[]];
