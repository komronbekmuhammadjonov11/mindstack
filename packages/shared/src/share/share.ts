// Plain types and constants only: the web app imports these, and zod must stay out of its bundle.

/** Most notes one shared deck may hold. */
export const MAX_SHARED_NOTES = 5000;

/** One note of a shared deck: its text, its image and whether it also asks back → front. */
export interface SharedNote {
  front: string;
  back: string;
  description: string;
  imageId: string | null;
  reversed: boolean;
}

/** What the owner sends to publish a deck, or to update a deck already shared. */
export interface ShareDeckInput {
  /** The owner's deck, so sharing it again keeps the same link. */
  deckId: string;
  title: string;
  notes: SharedNote[];
}

/** The owner's view of a shared deck. */
export interface ShareInfo {
  slug: string;
  noteCount: number;
  updatedAt: string;
}

/** What anyone with the link sees. */
export interface SharedDeck {
  slug: string;
  title: string;
  author: string | null;
  notes: SharedNote[];
  updatedAt: string;
}

export const ShareErrorCode = { NotFound: "share_not_found" } as const;
