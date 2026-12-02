import { Global, Inject, Module, type OnApplicationShutdown } from "@nestjs/common";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { ENV } from "../config/config-module.js";
import type { Env } from "../config/env.js";
import * as schema from "./schema/index.js";

export const DB = Symbol("DB");
const CLIENT = Symbol("PG_CLIENT");

export type Database = PostgresJsDatabase<typeof schema>;

@Global()
@Module({
  providers: [
    {
      provide: CLIENT,
      inject: [ENV],
      // The connection opens lazily on the first query, so the server boots even if the database is down.
      useFactory: (env: Env) => postgres(env.DATABASE_URL, { max: 10 }),
    },
    {
      provide: DB,
      inject: [CLIENT],
      useFactory: (client: postgres.Sql): Database => drizzle(client, { schema }),
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(CLIENT) private readonly client: postgres.Sql) {}

  async onApplicationShutdown() {
    await this.client.end({ timeout: 5 });
  }
}
