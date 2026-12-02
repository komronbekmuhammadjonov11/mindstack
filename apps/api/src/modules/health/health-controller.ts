import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { type Database, DB } from "../../database/database-module.js";

@Controller("health")
export class HealthController {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Liveness: is the process up. Does not touch the database. */
  @Get()
  live() {
    return { status: "ok" };
  }

  /** Readiness: can we serve requests, i.e. does the database respond. */
  @Get("ready")
  async ready() {
    try {
      await this.db.execute(sql`select 1`);
    } catch {
      throw new ServiceUnavailableException({ status: "unavailable", database: "down" });
    }
    return { status: "ok", database: "up" };
  }
}
