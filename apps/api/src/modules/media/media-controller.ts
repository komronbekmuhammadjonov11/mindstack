import {
  type MediaCleanupResponse,
  type MediaDownloadResponse,
  type MediaUploadRequest,
  type MediaUploadResponse,
  mediaIdSchema,
  mediaUploadRequestSchema,
} from "@flashcard/shared";
import { Body, Controller, Get, HttpCode, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { sql } from "drizzle-orm";
import { ZodPipe } from "../../common/zod-pipe.js";
import { type Database, DB } from "../../database/database-module.js";
import { AuthGuard, CurrentAuth } from "../auth/auth-guard.js";
import type { AccessClaims } from "../auth/token-service.js";
import { StorageService } from "./storage-service.js";

@Controller("media")
@UseGuards(AuthGuard, ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 300 } })
export class MediaController {
  constructor(
    private readonly storage: StorageService,
    @Inject(DB) private readonly db: Database,
  ) {}

  /** Where to upload an image, unless this user has stored the same file already. */
  @Post("upload-url")
  @HttpCode(200)
  async uploadUrl(
    @CurrentAuth() auth: AccessClaims,
    @Body(new ZodPipe(mediaUploadRequestSchema)) body: MediaUploadRequest,
  ): Promise<MediaUploadResponse> {
    const key = this.storage.key(auth.userId, body.id);
    if (await this.storage.exists(key)) return { exists: true };
    return {
      exists: false,
      url: await this.storage.uploadUrl(key, body.mime, body.size),
      headers: { "Content-Type": body.mime },
    };
  }

  /** A short-lived link to one of this user's images. */
  @Get(":id/url")
  async downloadUrl(
    @CurrentAuth() auth: AccessClaims,
    @Param("id", new ZodPipe(mediaIdSchema)) id: string,
  ): Promise<MediaDownloadResponse> {
    return { url: await this.storage.downloadUrl(this.storage.key(auth.userId, id)) };
  }

  /**
   * Removes stored files of images the user's devices have deleted. A file stays while any live
   * note still points at it, so an image another device has just reused is never lost.
   */
  @Post("cleanup")
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async cleanup(@CurrentAuth() auth: AccessClaims): Promise<MediaCleanupResponse> {
    const rows = await this.db.execute<{ id: string }>(sql`
      select m.id from sync_rows m
      where m.user_id = ${auth.userId} and m."table" = 'media'
        and m.data->>'deletedAt' is not null
        and not exists (
          select 1 from sync_rows n
          where n.user_id = m.user_id and n."table" = 'notes'
            and n.data->>'deletedAt' is null
            and n.data->'fields'->>'Image' = m.id
        )`);
    const ids = [...rows].map((row) => row.id);
    await this.storage.deleteFiles(ids.map((id) => this.storage.key(auth.userId, id)));
    return { removed: ids.length };
  }
}
