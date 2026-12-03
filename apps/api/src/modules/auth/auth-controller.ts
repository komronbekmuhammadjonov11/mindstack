import {
  AuthErrorCode,
  type AuthProviders,
  type AuthResponse,
  type AuthUser,
  googleLoginInputSchema,
  idSchema,
  loginInputSchema,
  newRecoveryCodeInputSchema,
  type RecoveryCodeResponse,
  type RecoveryResponse,
  recoverInputSchema,
  registerInputSchema,
  type SessionInfo,
  type TelegramLoginInput,
  telegramLoginInputSchema,
} from "@flashcard/shared";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import type { FastifyReply, FastifyRequest } from "fastify";
import { ZodPipe } from "../../common/zod-pipe.js";
import { ENV } from "../../config/config-module.js";
import type { Env } from "../../config/env.js";
import { AuthGuard, CurrentAuth } from "./auth-guard.js";
import { AuthService, type SignedIn, type SignedInWithCode } from "./auth-service.js";
import { ProviderAuthService } from "./provider-auth-service.js";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "./refresh-cookie.js";
import { userAgent } from "./request-context.js";
import { type AccessClaims } from "./token-service.js";

// Guessing passwords should be slow: 10 attempts a minute per address.
@Controller("auth")
@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 10 } })
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly providers: ProviderAuthService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Post("register")
  async register(
    @Body(new ZodPipe(registerInputSchema)) body: {
      username: string;
      password: string;
      displayName?: string;
    },
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<RecoveryResponse> {
    const signedIn = await this.auth.register(body, { userAgent: userAgent(request) });
    return this.respondWithCode(signedIn, reply);
  }

  @Post("login")
  @HttpCode(200)
  async login(
    @Body(new ZodPipe(loginInputSchema)) body: { username: string; password: string },
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthResponse> {
    return this.respond(await this.auth.login(body, { userAgent: userAgent(request) }), reply);
  }

  /** Forgotten password: a new one with the recovery code. Stricter limit against guessing. */
  @Post("recover")
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async recover(
    @Body(new ZodPipe(recoverInputSchema)) body: {
      username: string;
      recoveryCode: string;
      password: string;
    },
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<RecoveryResponse> {
    const signedIn = await this.auth.recover(body, { userAgent: userAgent(request) });
    return this.respondWithCode(signedIn, reply);
  }

  @Post("recovery-code")
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async newRecoveryCode(
    @CurrentAuth() auth: AccessClaims,
    @Body(new ZodPipe(newRecoveryCodeInputSchema)) body: { password: string },
  ): Promise<RecoveryCodeResponse> {
    return { recoveryCode: await this.auth.newRecoveryCode(auth.userId, body.password) };
  }

  /** Which optional sign-in buttons the client should show. */
  @Get("providers")
  listProviders(): Promise<AuthProviders> {
    return this.providers.providers();
  }

  @Post("google")
  @HttpCode(200)
  async google(
    @Body(new ZodPipe(googleLoginInputSchema)) body: { credential: string },
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthResponse> {
    return this.respond(
      await this.providers.signInWithGoogle(body.credential, userAgent(request)),
      reply,
    );
  }

  @Post("telegram")
  @HttpCode(200)
  async telegram(
    @Body(new ZodPipe(telegramLoginInputSchema)) body: TelegramLoginInput,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthResponse> {
    return this.respond(await this.providers.signInWithTelegram(body, userAgent(request)), reply);
  }

  /** Called by the client on start-up and whenever the access token has expired. */
  @Post("refresh")
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  async refresh(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AuthResponse> {
    const token = readRefreshCookie(request);
    if (!token) throw new UnauthorizedException({ code: AuthErrorCode.Unauthorized });
    try {
      return this.respond(await this.auth.refresh(token), reply);
    } catch (error) {
      clearRefreshCookie(reply);
      throw error;
    }
  }

  @Post("logout")
  @HttpCode(204)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.auth.logout(readRefreshCookie(request));
    clearRefreshCookie(reply);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@CurrentAuth() auth: AccessClaims): Promise<AuthUser> {
    return this.auth.me(auth.userId);
  }

  @Get("sessions")
  @UseGuards(AuthGuard)
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  sessions(@CurrentAuth() auth: AccessClaims): Promise<SessionInfo[]> {
    return this.auth.listSessions(auth.userId, auth.sessionId);
  }

  @Delete("sessions/:id")
  @HttpCode(204)
  @UseGuards(AuthGuard)
  async revokeSession(
    @CurrentAuth() auth: AccessClaims,
    @Param("id", new ZodPipe(idSchema)) id: string,
  ): Promise<void> {
    await this.auth.revokeSession(auth.userId, id);
  }

  @Post("sessions/revoke-others")
  @HttpCode(204)
  @UseGuards(AuthGuard)
  async revokeOtherSessions(@CurrentAuth() auth: AccessClaims): Promise<void> {
    await this.auth.revokeOtherSessions(auth.userId, auth.sessionId);
  }

  private respond(signedIn: SignedIn, reply: FastifyReply): AuthResponse {
    setRefreshCookie(reply, signedIn.refreshToken, this.env);
    return { accessToken: signedIn.accessToken, user: signedIn.user };
  }

  private respondWithCode(signedIn: SignedInWithCode, reply: FastifyReply): RecoveryResponse {
    return { ...this.respond(signedIn, reply), recoveryCode: signedIn.recoveryCode };
  }
}
