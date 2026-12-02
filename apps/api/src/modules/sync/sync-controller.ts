import {
  type PullResponse,
  type PushRequest,
  type PushResponse,
  pullQuerySchema,
  pushRequestSchema,
} from "@flashcard/shared";
import { Body, Controller, Get, HttpCode, Post, Query, UseGuards } from "@nestjs/common";
import { ZodPipe } from "../../common/zod-pipe.js";
import { AuthGuard, CurrentAuth } from "../auth/auth-guard.js";
import type { AccessClaims } from "../auth/token-service.js";
import { SyncService } from "./sync-service.js";

@Controller("sync")
@UseGuards(AuthGuard)
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post("push")
  @HttpCode(200)
  push(
    @CurrentAuth() auth: AccessClaims,
    @Body(new ZodPipe(pushRequestSchema)) body: PushRequest,
  ): Promise<PushResponse> {
    return this.sync.push(auth.userId, body.changes);
  }

  @Get("pull")
  pull(
    @CurrentAuth() auth: AccessClaims,
    @Query(new ZodPipe(pullQuerySchema)) query: { cursor: string },
  ): Promise<PullResponse> {
    return this.sync.pull(auth.userId, query.cursor);
  }
}
