import type { Deck } from "@flashcard/shared";
import { subtreeIds } from "@/entities/deck";
import type { BrowseRow } from "./use-browse-rows";

export const STATE_FILTERS = ["all", "new", "learning", "review", "suspended"] as const;
export type StateFilter = (typeof STATE_FILTERS)[number];

export const SORTS = ["newest", "oldest", "alphabetical", "due"] as const;
export type Sort = (typeof SORTS)[number];

export interface Filters {
  query: string;
  deckId: string;
  state: StateFilter;
  tag: string;
  sort: Sort;
}

export const DEFAULT_FILTERS: Filters = {
  query: "",
  deckId: "",
  state: "all",
  tag: "",
  sort: "newest",
};

export function filterRows(
  rows: readonly BrowseRow[],
  decks: readonly Deck[],
  filters: Filters,
): BrowseRow[] {
  const needle = filters.query.trim().toLowerCase();
  const inDecks = filters.deckId ? new Set(subtreeIds(decks, filters.deckId)) : null;
  const result = rows.filter((row) => {
    if (inDecks && !inDecks.has(row.deckId)) return false;
    if (filters.tag && !row.tags.includes(filters.tag)) return false;
    if (filters.state === "suspended" && !row.suspended) return false;
    if (filters.state !== "all" && filters.state !== "suspended" && row.stage !== filters.state)
      return false;
    if (needle) {
      const text = [row.front, row.back, row.description, ...row.tags].join("\n").toLowerCase();
      if (!text.includes(needle)) return false;
    }
    return true;
  });
  const compare: Record<Sort, (a: BrowseRow, b: BrowseRow) => number> = {
    newest: (a, b) => b.createdAt - a.createdAt,
    oldest: (a, b) => a.createdAt - b.createdAt,
    alphabetical: (a, b) => a.front.localeCompare(b.front),
    due: (a, b) => a.due - b.due,
  };
  return result.sort(compare[filters.sort]);
}
