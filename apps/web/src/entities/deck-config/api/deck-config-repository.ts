import { DEFAULT_DECK_CONFIG, DEFAULT_DECK_CONFIG_ID, type DeckConfig } from "@flashcard/shared";
import { db } from "@/shared/db";

/** For now every deck uses the default preset. It is stored only once the user changes it. */
export async function getDeckConfig(): Promise<DeckConfig> {
  return (await db.deckConfigs.get(DEFAULT_DECK_CONFIG_ID)) ?? DEFAULT_DECK_CONFIG;
}

export async function saveDeckConfig(
  changes: Partial<Omit<DeckConfig, "id" | "createdAt" | "updatedAt" | "deletedAt">>,
): Promise<void> {
  const now = Date.now();
  const current = await getDeckConfig();
  await db.deckConfigs.put({
    ...current,
    ...changes,
    createdAt: current.createdAt || now,
    updatedAt: now,
  });
}
