import {
  type MediaDownloadResponse,
  type MediaUploadRequest,
  type MediaUploadResponse,
  mediaIdSchema,
  mediaUploadRequestSchema,
} from "@flashcard/shared";
import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { ZodPipe } from "../../common/zod-pipe.js";
import { AuthGuard, CurrentAuth } from "../auth/auth-guard.js";
import type { AccessClaims } from "../auth/token-service.js";
import { StorageService } from "./storage-service.js";

@Controller("media")
@UseGuards(AuthGuard, ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 300 } })
export class MediaController {
  constructor(private readonly storage: StorageService) {}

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
}
