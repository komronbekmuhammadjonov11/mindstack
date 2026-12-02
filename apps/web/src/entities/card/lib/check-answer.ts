/** Lower case, no accents, punctuation or extra spaces, so only the words themselves count. */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Whether a typed answer matches the card's answer. Forgiving about case, accents and
 * punctuation. An answer listing alternatives ("big, large" or "big; large") accepts any one
 * of them as well as the whole text.
 */
export function isAnswerCorrect(typed: string, answer: string): boolean {
  const given = normalize(typed);
  if (!given) return false;
  const options = [answer, ...answer.split(/[,;/\n]/)];
  return options.some((option) => normalize(option) === given);
}
