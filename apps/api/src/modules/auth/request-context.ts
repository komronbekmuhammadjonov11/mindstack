import type { FastifyRequest } from "fastify";

export function userAgent(request: FastifyRequest): string | null {
  return request.headers["user-agent"]?.slice(0, 300) ?? null;
}
