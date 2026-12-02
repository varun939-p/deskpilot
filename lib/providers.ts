import { createCohere, type CohereProvider } from "@ai-sdk/cohere";
import { createGroq, type GroqProvider } from "@ai-sdk/groq";
import { requireEnv } from "@/lib/env";

let cohereClient: CohereProvider | undefined;
let groqClient: GroqProvider | undefined;

/** Cohere: embeddings + reranking. Created lazily so imports never need keys. */
export function cohere(): CohereProvider {
  cohereClient ??= createCohere({ apiKey: requireEnv("COHERE_API_KEY") });
  return cohereClient;
}

/** Groq: answer generation + query rewriting. */
export function groq(): GroqProvider {
  groqClient ??= createGroq({ apiKey: requireEnv("GROQ_API_KEY") });
  return groqClient;
}
