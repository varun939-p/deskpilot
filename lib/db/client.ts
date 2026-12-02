import postgres, { type Sql } from "postgres";
import { requireEnv } from "@/lib/env";

let client: Sql | undefined;

/**
 * Shared postgres.js client. All queries use tagged templates, so every value
 * is sent as a bind parameter — never string-concatenated into SQL.
 *
 * `prepare: false` keeps it compatible with Neon's PgBouncer pooler
 * (transaction mode), which is what serverless functions should connect to.
 * Note: postgres.js returns `bigint` columns as strings (no precision loss).
 */
export function db(): Sql {
  client ??= postgres(requireEnv("DATABASE_URL"), {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => {},
  });
  return client;
}

export async function closeDb(): Promise<void> {
  if (client) {
    await client.end({ timeout: 5 });
    client = undefined;
  }
}
