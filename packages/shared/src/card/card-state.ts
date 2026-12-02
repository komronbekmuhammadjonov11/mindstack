import { z } from "zod";

/** Same values as ts-fsrs: stored as numbers in the database. */
export const CardState = { New: 0, Learning: 1, Review: 2, Relearning: 3 } as const;
export type CardState = (typeof CardState)[keyof typeof CardState];
export const cardStateSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
