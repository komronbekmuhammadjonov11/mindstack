import {
  idSchema,
  type MediaDownloadResponse,
  mediaIdSchema,
  type ShareDeckInput,
  type SharedDeck,
  type ShareInfo,
  shareDeckInputSchema,
  shareSlugSchema,
} from "@flashcard/shared";
import { Body, Controller, Delete, Get, HttpCode, Param, Put, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { ZodPipe } from "../../common/zod-pipe.js";
import { AuthGuard, CurrentAuth } from "../auth/auth-guard.js";
import type { AccessClaims } from "../auth/token-service.js";
import { ShareService } from "./share-service.js";

@Controller("shares")
@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 60 } })
export class ShareController {
  constructor(private readonly shares: ShareService) {}

  /** Shares a deck by link, or updates the cards behind its existing link. */
  @Put()
  @UseGuards(AuthGuard)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  publish(
    @CurrentAuth() auth: AccessClaims,
    @Body(new ZodPipe(shareDeckInputSchema)) body: ShareDeckInput,
  ): Promise<ShareInfo> {
    return this.shares.publish(auth.userId, body);
  }

  @Get("deck/:deckId")
  @UseGuards(AuthGuard)
  async forDeck(
    @CurrentAuth() auth: AccessClaims,
    @Param("deckId", new ZodPipe(idSchema)) deckId: string,
  ): Promise<{ share: ShareInfo | null }> {
    return { share: await this.shares.findForDeck(auth.userId, deckId) };
  }

  @Delete("deck/:deckId")
  @HttpCode(204)
  @UseGuards(AuthGuard)
  async unpublish(
    @CurrentAuth() auth: AccessClaims,
    @Param("deckId", new ZodPipe(idSchema)) deckId: string,
  ): Promise<void> {
    await this.shares.unpublish(auth.userId, deckId);
  }

  /** Open to anyone with the link. */
  @Get(":slug")
  get(@Param("slug", new ZodPipe(shareSlugSchema)) slug: string): Promise<SharedDeck> {
    return this.shares.get(slug);
  }

  @Get(":slug/media/:mediaId")
  @Throttle({ default: { ttl: 60_000, limit: 600 } })
  async media(
    @Param("slug", new ZodPipe(shareSlugSchema)) slug: string,
    @Param("mediaId", new ZodPipe(mediaIdSchema)) mediaId: string,
  ): Promise<MediaDownloadResponse> {
    return { url: await this.shares.mediaUrl(slug, mediaId) };
  }
}
