import type { Deck } from "@flashcard/shared";

export interface DeckNode {
  deck: Deck;
  depth: number;
  hasChildren: boolean;
}

function childrenByParent(decks: readonly Deck[]): Map<string | null, Deck[]> {
  const ids = new Set(decks.map((deck) => deck.id));
  const map = new Map<string | null, Deck[]>();
  for (const deck of decks) {
    // A deck whose parent is gone is shown at the top level rather than lost.
    const parent = deck.parentId && ids.has(deck.parentId) ? deck.parentId : null;
    map.set(parent, [...(map.get(parent) ?? []), deck]);
  }
  for (const list of map.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return map;
}

/** Decks in display order: each parent followed by its children, sorted by name. */
export function flattenDeckTree(decks: readonly Deck[]): DeckNode[] {
  const children = childrenByParent(decks);
  const result: DeckNode[] = [];
  const visit = (parent: string | null, depth: number) => {
    for (const deck of children.get(parent) ?? []) {
      result.push({ deck, depth, hasChildren: children.has(deck.id) });
      visit(deck.id, depth + 1);
    }
  };
  visit(null, 0);
  return result;
}

/** The deck and all of its descendants. */
export function subtreeIds(decks: readonly Deck[], rootId: string): string[] {
  const children = childrenByParent(decks);
  const result: string[] = [];
  const visit = (id: string) => {
    result.push(id);
    for (const child of children.get(id) ?? []) visit(child.id);
  };
  visit(rootId);
  return result;
}

/** The deck's ancestors from the top level down, not including the deck itself. */
export function ancestors(decks: readonly Deck[], id: string): Deck[] {
  const byId = new Map(decks.map((deck) => [deck.id, deck]));
  const result: Deck[] = [];
  let parentId = byId.get(id)?.parentId;
  while (parentId && byId.has(parentId) && result.length < decks.length) {
    const parent = byId.get(parentId) as Deck;
    result.unshift(parent);
    parentId = parent.parentId;
  }
  return result;
}
