import "./load-env";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { closeDb, db } from "@/lib/db/client";

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

/** Applies db/migrations/*.sql in filename order, each once, each in a transaction. */
async function main(): Promise<void> {
  const sql = db();
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`;

  const applied = new Set(
    (await sql<{ name: string }[]>`SELECT name FROM schema_migrations`).map((r) => r.name),
  );
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`skip   ${file}`);
      continue;
    }
    const ddl = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await sql.begin(async (tx) => {
      // Trusted, version-controlled DDL with no user input: unsafe() is fine here.
      await tx.unsafe(ddl);
      await tx`INSERT INTO schema_migrations (name) VALUES (${file})`;
    });
    console.log(`apply  ${file}`);
  }

  const [ext] = await sql<{ extversion: string }[]>`
    SELECT extversion FROM pg_extension WHERE extname = 'vector'`;
  console.log(`pgvector ${ext?.extversion ?? "not installed"} — migrations up to date`);
}

main()
  .catch((error: unknown) => {
    console.error("Migration failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
