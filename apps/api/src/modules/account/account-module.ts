import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth-module.js";
import { MediaModule } from "../media/media-module.js";
import { ShareModule } from "../share/share-module.js";
import { AccountController } from "./account-controller.js";

@Module({
  imports: [AuthModule, MediaModule, ShareModule],
  controllers: [AccountController],
})
export class AccountModule {}
