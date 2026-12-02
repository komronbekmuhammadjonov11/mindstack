import type { FastifyReply, FastifyRequest } from "fastify";
import type { Env } from "../../config/env.js";
import { SESSION_TTL_MS } from "./auth-service.js";

export const REFRESH_COOKIE = "ms_refresh";
/** The cookie is only ever sent to the auth endpoints. */
const COOKIE_PATH = "/api/auth";

export function setRefreshCookie(reply: FastifyReply, token: string, env: Env): void {
  reply.setCookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: COOKIE_PATH,
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function clearRefreshCookie(reply: FastifyReply): void {
  reply.clearCookie(REFRESH_COOKIE, { path: COOKIE_PATH });
}

export function readRefreshCookie(request: FastifyRequest): string | undefined {
  return request.cookies[REFRESH_COOKIE];
}
