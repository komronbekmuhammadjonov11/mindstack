import { randomInt } from "node:crypto";
import {
  newId,
  type ShareDeckInput,
  type SharedDeck,
  type SharedNote,
  ShareErrorCode,
  type ShareInfo,
} from "@flashcard/shared";
import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { type Database, DB } from "../../database/database-module.js";
import { sharedDecks, users } from "../../database/schema/index.js";
import { StorageService } from "../media/storage-service.js";

const SLUG_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function newSlug(): string {
  return Array.from({ length: 10 }, () => SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)]).join("");
}

type SharedDeckRow = typeof sharedDecks.$inferSelect;

@Injectable()
export class ShareService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly storage: StorageService,
  ) {}

  /** Where a shared deck keeps its copies of the owner's images. */
  private mediaKey(shareId: string, mediaId: string): string {
    return `shares/${shareId}/media/${mediaId}`;
  }

  /**
   * Publishes a deck, or replaces the copy behind an existing link with the current notes.
   * Images are copied out of the owner's private files; one that was never uploaded is dropped.
   */
  async publish(ownerId: string, input: ShareDeckInput): Promise<ShareInfo> {
    const [existing] = await this.db
      .select()
      .from(sharedDecks)
      .where(and(eq(sharedDecks.ownerId, ownerId), eq(sharedDecks.deckId, input.deckId)));
    const id = existing?.id ?? newId();

    const notes = await this.copyImages(ownerId, id, input.notes, existing !== undefined);
    const now = new Date();
    const values = { title: input.title, noteCount: notes.length, notes, updatedAt: now };
    const [row] = existing
      ? await this.db.update(sharedDecks).set(values).where(eq(sharedDecks.id, id)).returning()
      : await this.db
          .insert(sharedDecks)
          .values({ id, ownerId, deckId: input.deckId, slug: newSlug(), ...values })
          .returning();
    if (!row) throw new Error("Shared deck was not saved");
    return this.info(row);
  }

  private async copyImages(
    ownerId: string,
    shareId: string,
    notes: SharedNote[],
    replacing: boolean,
  ): Promise<SharedNote[]> {
    if (!this.storage.enabled) return notes.map((note) => ({ ...note, imageId: null }));
    if (replacing) await this.storage.deletePrefix(`shares/${shareId}/`);
    const copied = new Map<string, boolean>();
    for (const imageId of new Set(notes.flatMap((note) => note.imageId ?? []))) {
      copied.set(
        imageId,
        await this.storage.copy(
          this.storage.key(ownerId, imageId),
          this.mediaKey(shareId, imageId),
        ),
      );
    }
    return notes.map((note) =>
      note.imageId && !copied.get(note.imageId) ? { ...note, imageId: null } : note,
    );
  }

  async findForDeck(ownerId: string, deckId: string): Promise<ShareInfo | null> {
    const [row] = await this.db
      .select()
      .from(sharedDecks)
      .where(and(eq(sharedDecks.ownerId, ownerId), eq(sharedDecks.deckId, deckId)));
    return row ? this.info(row) : null;
  }

  /** Stops sharing: the link stops working and the image copies are deleted. */
  async unpublish(ownerId: string, deckId: string): Promise<void> {
    const [row] = await this.db
      .delete(sharedDecks)
      .where(and(eq(sharedDecks.ownerId, ownerId), eq(sharedDecks.deckId, deckId)))
      .returning({ id: sharedDecks.id });
    if (row) await this.storage.deletePrefix(`shares/${row.id}/`);
  }

  /** Deletes the image copies of all of a user's shared decks, for account deletion. */
  async deleteOwnerFiles(ownerId: string): Promise<void> {
    const rows = await this.db
      .select({ id: sharedDecks.id })
      .from(sharedDecks)
      .where(eq(sharedDecks.ownerId, ownerId));
    for (const row of rows) await this.storage.deletePrefix(`shares/${row.id}/`);
  }

  async get(slug: string): Promise<SharedDeck> {
    const [found] = await this.db
      .select({ deck: sharedDecks, author: users.displayName })
      .from(sharedDecks)
      .innerJoin(users, eq(users.id, sharedDecks.ownerId))
      .where(eq(sharedDecks.slug, slug));
    if (!found) throw new NotFoundException({ code: ShareErrorCode.NotFound });
    return {
      slug: found.deck.slug,
      title: found.deck.title,
      author: found.author,
      notes: found.deck.notes,
      updatedAt: found.deck.updatedAt.toISOString(),
    };
  }

  /** A short-lived link to an image of a shared deck. */
  async mediaUrl(slug: string, mediaId: string): Promise<string> {
    const [row] = await this.db
      .select({ id: sharedDecks.id, notes: sharedDecks.notes })
      .from(sharedDecks)
      .where(eq(sharedDecks.slug, slug));
    if (!row?.notes.some((note) => note.imageId === mediaId)) {
      throw new NotFoundException({ code: ShareErrorCode.NotFound });
    }
    return this.storage.downloadUrl(this.mediaKey(row.id, mediaId));
  }

  private info(row: SharedDeckRow): ShareInfo {
    return { slug: row.slug, noteCount: row.noteCount, updatedAt: row.updatedAt.toISOString() };
  }
}
