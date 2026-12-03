const MAX_LENGTH = 160;
const MIN_SENTENCE_LENGTH = 70;

/** Shortens a text to what Google shows: up to the last full sentence that fits, or the last whole word. */
export function metaDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_LENGTH) return clean;
  const sentences = clean.slice(0, MAX_LENGTH + 1).match(/^.*[.!?](?=\s)/)?.[0];
  if (sentences && sentences.length >= MIN_SENTENCE_LENGTH) return sentences;
  const words = clean.slice(0, MAX_LENGTH);
  return `${words.slice(0, words.lastIndexOf(" ")).replace(/[\s,;:.–—-]+$/, "")}…`;
}
