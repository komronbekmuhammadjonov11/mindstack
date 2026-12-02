import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const DATABASE_URL = "postgres://user:pass@localhost:5432/db";

describe("parseEnv", () => {
  it("applies defaults", () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: "development",
      PORT: 3000,
      DATABASE_URL,
      CORS_ORIGINS: ["http://localhost:5173"],
    });
  });

  it("coerces PORT to a number and splits the CORS list", () => {
    const env = parseEnv({
      DATABASE_URL,
      PORT: "8080",
      CORS_ORIGINS: "https://a.example, https://b.example,",
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(["https://a.example", "https://b.example"]);
  });

  it("throws when DATABASE_URL is missing", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a non-postgres URL", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://localhost/db" })).toThrow(/DATABASE_URL/);
  });
});
