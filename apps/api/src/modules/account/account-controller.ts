import { Controller, Delete, HttpCode, Inject, Res, UseGuards } from "@nestjs/common";
import { eq } from "drizzle-orm";
import type { FastifyReply } from "fastify";
import { type Database, DB } from "../../database/database-module.js";
import { users } from "../../database/schema/index.js";
import { AuthGuard, CurrentAuth } from "../auth/auth-guard.js";
import { clearRefreshCookie } from "../auth/refresh-cookie.js";
import type { AccessClaims } from "../auth/token-service.js";
import { StorageService } from "../media/storage-service.js";

@Controller("account")
@UseGuards(AuthGuard)
export class AccountController {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly storage: StorageService,
  ) {}

  /**
   * Deletes the account and everything in it: images in storage first, then the user, which
   * cascades to sessions, linked sign-in methods, email links and all synced data.
   */
  @Delete()
  @HttpCode(204)
  async delete(
    @CurrentAuth() auth: AccessClaims,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.storage.deleteUserFiles(auth.userId);
    await this.db.delete(users).where(eq(users.id, auth.userId));
    clearRefreshCookie(reply);
  }
}
