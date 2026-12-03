import { z } from "zod";

import { RECOVERY_CODE_ALPHABET, RECOVERY_CODE_LENGTH } from "./auth-types.js";

/** Usernames are compared case-insensitively, so they are always stored lowercased. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,32}$/);

export const passwordSchema = z.string().min(8).max(200);

/**
 * Accepts the code as shown (`K7QM-2XPF-...`) or typed loosely (spaces, lowercase) and returns the
 * bare uppercase characters, which is the form the server hashes.
 */
export const recoveryCodeSchema = z
  .string()
  .max(64)
  .transform((code) => code.toUpperCase().replace(/[^0-9A-Z]/g, ""))
  .refine(
    (code) =>
      code.length === RECOVERY_CODE_LENGTH &&
      [...code].every((char) => RECOVERY_CODE_ALPHABET.includes(char)),
  );

export const registerInputSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(80).optional(),
});
export type RegisterInput = z.input<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(200),
});
export type LoginInput = z.input<typeof loginInputSchema>;

/** Sets a new password with the recovery code shown at sign-up. */
export const recoverInputSchema = z.object({
  username: usernameSchema,
  recoveryCode: recoveryCodeSchema,
  password: passwordSchema,
});
export type RecoverInput = z.input<typeof recoverInputSchema>;

/** A new recovery code replaces the old one; the current password proves it is the owner. */
export const newRecoveryCodeInputSchema = z.object({ password: z.string().min(1).max(200) });
export type NewRecoveryCodeInput = z.input<typeof newRecoveryCodeInputSchema>;

/** The ID token Google Identity Services returns to the page. */
export const googleLoginInputSchema = z.object({ credential: z.string().min(1).max(4096) });
export type GoogleLoginInput = z.input<typeof googleLoginInputSchema>;

/** Exactly what the Telegram Login Widget passes to its callback. */
export const telegramLoginInputSchema = z.object({
  id: z.number().int(),
  first_name: z.string().max(256).optional(),
  last_name: z.string().max(256).optional(),
  username: z.string().max(64).optional(),
  photo_url: z.string().max(1024).optional(),
  auth_date: z.number().int(),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
export type TelegramLoginInput = z.input<typeof telegramLoginInputSchema>;
