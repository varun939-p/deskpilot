import { z } from "zod";
import { errorSummary, log } from "@/lib/log";
import { retrieve } from "@/lib/retrieval/retrieve";
import { RETRIEVAL_MODES } from "@/lib/retrieval/types";
import { checkAdminAccess } from "@/lib/security/admin-auth";
import { TENANT_IDS } from "@/lib/tenants";

export const runtime = "nodejs";
export const maxDuration = 30;

const bodySchema = z
  .object({
    tenantId: z.enum(TENANT_IDS),
    query: z.string().trim().min(1).max(500),
    mode: z.enum(RETRIEVAL_MODES).default("hybrid_rerank"),
  })
  .strict();

/**
 * Admin-only retrieval inspector for comparing modes on live data.
 * Requires `Authorization: Bearer $ADMIN_TOKEN`; returns 404 when disabled
 * (the default in production) so it doesn't advertise its existence.
 */
export async function POST(request: Request): Promise<Response> {
  const access = checkAdminAccess(request.headers.get("authorization"));
  if (access === "disabled") return Response.json({ error: "Not found" }, { status: 404 });
  if (access === "unauthorized") {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  try {
    const { tenantId, query, mode } = parsed.data;
    const result = await retrieve(query, tenantId, mode);
    return Response.json({
      mode: result.mode,
      rerankFailed: result.rerankFailed,
      timings: result.timings,
      chunks: result.chunks.slice(0, 10).map((c) => ({
        sourcePath: c.sourcePath,
        headingPath: c.headingPath,
        scores: c.scores,
        preview: c.content.slice(0, 280),
      })),
    });
  } catch (error) {
    log.error("admin_retrieve_failed", { error: errorSummary(error) });
    return Response.json({ error: "Retrieval failed." }, { status: 500 });
  }
}
