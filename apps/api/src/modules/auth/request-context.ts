import { DEFAULT_LOCALE, isLocale, type Locale } from "@flashcard/shared";
import type { FastifyRequest } from "fastify";

/** The interface language the client sends in `X-Locale`, for emails. */
export function requestLocale(request: FastifyRequest): Locale {
  const value = request.headers["x-locale"];
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function userAgent(request: FastifyRequest): string | null {
  return request.headers["user-agent"]?.slice(0, 300) ?? null;
}
