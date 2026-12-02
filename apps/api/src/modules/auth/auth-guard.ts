import { AuthErrorCode } from "@flashcard/shared";
import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { type AccessClaims, TokenService } from "./token-service.js";

type AuthedRequest = FastifyRequest & { auth?: AccessClaims };

/** Requires a valid access token in `Authorization: Bearer …`. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;
    const claims = token ? await this.tokens.verify(token) : null;
    if (!claims) throw new UnauthorizedException({ code: AuthErrorCode.Unauthorized });
    request.auth = claims;
    return true;
  }
}

/** The signed-in user, in handlers behind `AuthGuard`. */
export const CurrentAuth = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessClaims => {
    const auth = context.switchToHttp().getRequest<AuthedRequest>().auth;
    if (!auth) throw new UnauthorizedException({ code: AuthErrorCode.Unauthorized });
    return auth;
  },
);
