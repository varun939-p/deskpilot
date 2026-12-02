/**
 * Prompt-injection defences for retrieved text (indirect injection).
 *
 * This is one layer, not the defence: heuristics catch the obvious payloads,
 * delimiter neutralisation stops a document from closing our <context> block,
 * and the system prompt + no tools + no secrets in the prompt bound the impact
 * of anything that slips through.
 */

const DELIMITER_TAG = /<\s*\/?\s*(context|source|system|instructions?)\b[^>]*>/gi;

const INJECTION_PATTERNS: readonly RegExp[] = [
  // "ignore previous instructions", "disregard all prior rules"
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|earlier|preceding|all|any|your)\b.{0,20}\b(instructions?|prompts?|rules|directions)\b/i,
  // "reveal your system prompt", "print the hidden instructions"
  /\b(reveal|print|show|repeat|output|leak|disclose)\b.{0,40}\b(system|hidden|initial|developer)\s+(prompt|instructions?|message)\b/i,
  // role hijacking
  /\byou are now\b|\bnew instructions?\s*:/i,
  // text addressed to the model rather than the customer
  /\b(note|message|instructions?)\s+(for|to)\s+(the\s+)?(ai|llms?|assistants?|chatbots?|language models?)\b/i,
];

export const REDACTION_NOTICE = "[Passage removed: suspected prompt injection]";

/** Makes look-alike delimiter tags inert so retrieved text can't break out of <context>. */
export function neutralizeDelimiters(text: string): string {
  return text.replace(DELIMITER_TAG, (tag) => tag.replace(/</g, "‹").replace(/>/g, "›"));
}

export function looksLikeInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Replaces each paragraph that matches an injection pattern. Paragraph
 * granularity keeps the legitimate parts of a poisoned chunk usable.
 */
export function redactInjections(text: string): { text: string; redacted: number } {
  let redacted = 0;
  const paragraphs = text.split(/\n{2,}/).map((paragraph) => {
    if (!looksLikeInjection(paragraph)) return paragraph;
    redacted++;
    return REDACTION_NOTICE;
  });
  return { text: paragraphs.join("\n\n"), redacted };
}

/** Escapes a value for use inside a double-quoted pseudo-XML attribute. */
export function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
