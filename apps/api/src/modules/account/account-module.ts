import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth-module.js";
import { MediaModule } from "../media/media-module.js";
import { AccountController } from "./account-controller.js";

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [AccountController],
})
export class AccountModule {}
