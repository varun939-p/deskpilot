// Load .env / .env.local exactly the way `next dev` does, for CLI scripts.
// Must be the first import of every script.
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
