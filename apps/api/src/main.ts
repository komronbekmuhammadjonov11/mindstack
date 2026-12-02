import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { AppModule } from "./app-module.js";
import { ENV } from "./config/config-module.js";
import type { Env } from "./config/env.js";

const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
const env = app.get<Env>(ENV);

app.setGlobalPrefix("api");
app.enableCors({ origin: env.CORS_ORIGINS, credentials: true });
app.enableShutdownHooks();

// 0.0.0.0 so the server is reachable from outside a Docker container.
await app.listen(env.PORT, "0.0.0.0");
