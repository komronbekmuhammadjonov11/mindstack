import { Global, Module } from "@nestjs/common";
import { parseEnv } from "./env.js";

export const ENV = Symbol("ENV");

@Global()
@Module({
  providers: [
    {
      provide: ENV,
      useFactory: () => {
        try {
          process.loadEnvFile(".env");
        } catch {
          // Without a .env file, variables come from the environment (as in production).
        }
        return parseEnv(process.env);
      },
    },
  ],
  exports: [ENV],
})
export class ConfigModule {}
