// Load .env / .env.local exactly the way `next dev` does, for CLI scripts.
// Must be the first import of every script.
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
