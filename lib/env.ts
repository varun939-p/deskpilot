import { z } from "zod";

/** Treat empty strings (e.g. `KEY=` copied from .env.example) as unset. */
const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const envSchema = z.object({
  DATABASE_URL: optionalString,
  GROQ_API_KEY: optionalString,
  GROQ_MODEL: optionalString.default("openai/gpt-oss-120b"),
  GROQ_FAST_MODEL: optionalString.default("openai/gpt-oss-20b"),
  COHERE_API_KEY: optionalString,
  ADMIN_TOKEN: optionalString,
  ADMIN_ROUTES_ENABLED: optionalString,
  UPSTASH_REDIS_REST_URL: optionalString,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  NODE_ENV: optionalString,
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Parsed server environment. Lazy so tests and builds don't need secrets. */
export function env(): Env {
  cached ??= envSchema.parse(process.env);
  return cached;
}

type RequiredKey = "DATABASE_URL" | "GROQ_API_KEY" | "COHERE_API_KEY";

export function requireEnv(key: RequiredKey): string {
  const value = env()[key];
  if (!value) {
    throw new Error(`Missing required environment variable ${key}. See .env.example.`);
  }
  return value;
}
