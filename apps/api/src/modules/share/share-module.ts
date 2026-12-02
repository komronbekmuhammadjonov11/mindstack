import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth-module.js";
import { MediaModule } from "../media/media-module.js";
import { ShareController } from "./share-controller.js";
import { ShareService } from "./share-service.js";

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [ShareController],
  providers: [ShareService],
  exports: [ShareService],
})
export class ShareModule {}
