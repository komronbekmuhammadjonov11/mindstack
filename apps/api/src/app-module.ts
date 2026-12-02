import { Module } from "@nestjs/common";
import { ConfigModule } from "./config/config-module.js";
import { DatabaseModule } from "./database/database-module.js";
import { HealthModule } from "./modules/health/health-module.js";

// Infrastructure modules first, then one module per feature under src/modules.
@Module({
  imports: [ConfigModule, DatabaseModule, HealthModule],
})
export class AppModule {}
