import "./load-env";
import { stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { closeDb } from "@/lib/db/client";
import { ingestDirectory } from "@/lib/ingest/ingest";
import { isAllowedTenant } from "@/lib/security/tenant-allowlist";
import { TENANT_IDS } from "@/lib/tenants";

/**
 * Usage: npm run ingest -- --tenant novapay --path ./data/novapay
 * CLI only — ingestion is deliberately not exposed as a public endpoint.
 */
async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { tenant: { type: "string" }, path: { type: "string" } },
  });
  if (!isAllowedTenant(values.tenant)) {
    throw new Error(`--tenant must be one of: ${TENANT_IDS.join(", ")}`);
  }
  if (!values.path) throw new Error("--path is required");

  const root = path.resolve(values.path);
  if (!(await stat(root)).isDirectory()) throw new Error(`${root} is not a directory`);

  const started = performance.now();
  const summary = await ingestDirectory(values.tenant, root);
  console.table(summary);
  console.log(`Ingested tenant "${values.tenant}" in ${Math.round(performance.now() - started)} ms`);
}

main()
  .catch((error: unknown) => {
    console.error("Ingest failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
