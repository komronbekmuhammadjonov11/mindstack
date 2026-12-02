import { useSyncExternalStore } from "react";

// Which deck the learn screen studies; null means all decks. Kept per device, like a filter.
const KEY = "fc-study-scope";
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setStudyScope(deckId: string | null) {
  try {
    if (deckId) localStorage.setItem(KEY, deckId);
    else localStorage.removeItem(KEY);
  } catch {
    // Not remembering the choice is fine.
  }
  for (const listener of listeners) listener();
}

/** The chosen deck ID, or null for all decks. The deck may since have been deleted. */
export function useStudyScope(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => null,
  );
}
