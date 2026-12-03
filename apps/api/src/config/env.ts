import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Apply database migrations before the server starts listening. */
  MIGRATE_ON_START: z.stringbool().default(false),
  /** Comma-separated list. */
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  /** Where the web app runs; links in emails point here. */
  APP_URL: z.url().default("http://localhost:5173"),
  /** Signs access tokens. Generate with: openssl rand -base64 48 */
  JWT_SECRET: z.string().min(32),

  /** e.g. smtps://user:pass@smtp.example.com. Without it, emails are printed to the log. */
  SMTP_URL: optional,
  MAIL_FROM: z.string().default("Mindstack <no-reply@mindstack.local>"),

  /** OAuth client ID for "Sign in with Google". Without it the option is turned off. */
  GOOGLE_CLIENT_ID: optional,
  /** Bot token for the Telegram Login Widget. Without it the option is turned off. */
  TELEGRAM_BOT_TOKEN: optional,

  /** S3-compatible storage for images. Without S3_BUCKET, images stay on each device. */
  S3_ENDPOINT: optional,
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: optional,
  S3_ACCESS_KEY: optional,
  S3_SECRET_KEY: optional,
});

export type Env = z.infer<typeof envSchema>;

/** The server refuses to start on bad config, so the error shows up at boot, not on the first request. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
