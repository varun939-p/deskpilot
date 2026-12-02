import "./load-env";
import { parseArgs } from "node:util";
import { closeDb } from "@/lib/db/client";
import { retrieve } from "@/lib/retrieval/retrieve";
import { RETRIEVAL_MODES, type RetrievalMode } from "@/lib/retrieval/types";
import { isAllowedTenant } from "@/lib/security/tenant-allowlist";

/**
 * Inspect retrieval from the terminal:
 *   npm run query -- --tenant novapay "What does ERR_KYC_104 mean?"
 *   npm run query -- --tenant novapay --mode vector "refund timeline"
 */
async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { tenant: { type: "string" }, mode: { type: "string" }, top: { type: "string" } },
  });
  const query = positionals.join(" ").trim();
  if (!isAllowedTenant(values.tenant) || !query) {
    throw new Error('Usage: npm run query -- --tenant <id> [--mode <mode>] "question"');
  }
  const modes = values.mode ? [values.mode] : [...RETRIEVAL_MODES];
  const top = Number(values.top ?? 5);

  for (const mode of modes) {
    if (!RETRIEVAL_MODES.includes(mode as RetrievalMode)) throw new Error(`Unknown mode ${mode}`);
    const result = await retrieve(query, values.tenant, mode as RetrievalMode);
    console.log(`\n=== ${mode} ${JSON.stringify(result.timings)}`);
    console.table(
      result.chunks.slice(0, top).map((c) => ({
        heading: c.headingPath.slice(0, 60),
        vec: c.scores.vectorRank,
        kw: c.scores.keywordRank,
        rrf: c.scores.rrfScore?.toFixed(4),
        rerank: c.scores.rerankScore?.toFixed(3),
      })),
    );
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
