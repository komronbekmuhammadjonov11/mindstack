import { Module } from "@nestjs/common";
import { AuthController } from "./auth-controller.js";
import { AuthGuard } from "./auth-guard.js";
import { AuthService } from "./auth-service.js";
import { ProviderAuthService } from "./provider-auth-service.js";
import { TokenService } from "./token-service.js";

@Module({
  controllers: [AuthController],
  providers: [AuthService, ProviderAuthService, TokenService, AuthGuard],
  exports: [AuthService, TokenService, AuthGuard],
})
export class AuthModule {}
