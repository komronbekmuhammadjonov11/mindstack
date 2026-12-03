import "reflect-metadata";
import fastifyCookie from "@fastify/cookie";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { AppModule } from "./app-module.js";
import { ENV } from "./config/config-module.js";
import type { Env } from "./config/env.js";
import { runMigrations } from "./database/run-migrations.js";

const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  // Behind a reverse proxy, trust it for the client IP (used by rate limiting).
  new FastifyAdapter({ trustProxy: true, bodyLimit: 5 * 1024 * 1024 }),
);
const env = app.get<Env>(ENV);
if (env.MIGRATE_ON_START) await runMigrations(env.DATABASE_URL);

await app.register(fastifyCookie);
app.setGlobalPrefix("api");
app.enableCors({ origin: env.CORS_ORIGINS, credentials: true });
app.enableShutdownHooks();

// 0.0.0.0 so the server is reachable from outside a Docker container.
await app.listen(env.PORT, "0.0.0.0");
