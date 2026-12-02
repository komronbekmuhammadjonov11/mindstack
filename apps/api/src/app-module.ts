import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigModule } from "./config/config-module.js";
import { DatabaseModule } from "./database/database-module.js";
import { AccountModule } from "./modules/account/account-module.js";
import { AuthModule } from "./modules/auth/auth-module.js";
import { HealthModule } from "./modules/health/health-module.js";
import { MailModule } from "./modules/mail/mail-module.js";
import { MediaModule } from "./modules/media/media-module.js";
import { ShareModule } from "./modules/share/share-module.js";
import { SyncModule } from "./modules/sync/sync-module.js";

// Infrastructure modules first, then one module per feature under src/modules.
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    MailModule,
    // Limits are set per controller; this is the fallback.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    HealthModule,
    AuthModule,
    SyncModule,
    MediaModule,
    ShareModule,
    AccountModule,
  ],
})
export class AppModule {}
