"use client";

import { TENANTS, type TenantId } from "@/lib/tenants";

const SOURCE_NOTES: Record<TenantId, string> = {
  novapay:
    "NovaPay is a fictional fintech company. Its help center is sample data written for this demo.",
  fastapi: "A subset of the official FastAPI tutorial, used under the MIT license.",
};

export function EmptyState({ tenantId, onAsk }: { tenantId: TenantId; onAsk: (q: string) => void }) {
  const tenant = TENANTS[tenantId];
  return (
    <div className="pt-6 sm:pt-12">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Ask the {tenant.name} {tenantId === "fastapi" ? "docs" : "help center"}
      </h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">
        Every answer comes from the docs and cites its sources. When the docs don&apos;t cover a
        question, DeskPilot tells you instead of guessing.
      </p>

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {tenant.starterQuestions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onAsk(question)}
              className="w-full py-3 text-left text-base hover:text-verified"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-muted">{SOURCE_NOTES[tenantId]}</p>
    </div>
  );
}
