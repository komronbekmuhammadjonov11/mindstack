import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { RECOVERY_CODE_ALPHABET, RECOVERY_CODE_LENGTH } from "@flashcard/shared";
import { hash, verify } from "@node-rs/argon2";

/** A random, URL-safe secret for refresh tokens. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Tokens are stored only as SHA-256 hashes, so a database leak does not expose them. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Argon2id with the library's recommended defaults. */
export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/**
 * A new recovery code, shown as `XXXX-XXXX-XXXX-XXXX`. Each byte picks one of 32 symbols, and 256
 * is a multiple of 32, so every symbol is equally likely.
 */
export function newRecoveryCode(): string {
  const chars = [...randomBytes(RECOVERY_CODE_LENGTH)].map(
    (byte) => RECOVERY_CODE_ALPHABET[byte % RECOVERY_CODE_ALPHABET.length],
  );
  return chars.join("").match(/.{4}/g)?.join("-") ?? "";
}

/** The stored form of a recovery code: SHA-256 of its bare uppercase characters. */
export function recoveryCodeHash(code: string): string {
  return sha256(code.toUpperCase().replace(/[^0-9A-Z]/g, ""));
}
