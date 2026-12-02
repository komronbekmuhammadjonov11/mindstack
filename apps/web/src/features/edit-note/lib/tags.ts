/** Tags typed as free text: separated by spaces or commas, duplicates removed. */
export function parseTags(text: string): string[] {
  const tags = text
    .split(/[\s,]+/)
    .map((tag) => tag.trim().slice(0, 60))
    .filter(Boolean);
  return [...new Set(tags)];
}

export function formatTags(tags: readonly string[]): string {
  return tags.join(" ");
}
