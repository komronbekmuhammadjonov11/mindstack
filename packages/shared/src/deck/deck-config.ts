/** Study options for a deck. Plain data and defaults only, so the web bundle stays free of zod. */
export interface DeckConfig {
  id: string;
  /** New cards introduced per study day. */
  newPerDay: number;
  /** Reviews shown per study day. */
  reviewsPerDay: number;
  /** Delays for new cards before they graduate: a number with m, h or d, e.g. "1m", "10m". */
  learningSteps: string[];
  /** Delays for forgotten review cards. */
  relearningSteps: string[];
  /** Probability of recall a review is scheduled for. */
  desiredRetention: number;
  /** Longest interval, in days. */
  maximumInterval: number;
  /** Hide the other cards of a note for the rest of the day once one of them is answered. */
  burySiblings: boolean;
  /** Local hour (0–23) at which a new study day begins, so late-night study counts as today. */
  dayStartHour: number;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

/** Fixed so every device refers to the same default preset. */
export const DEFAULT_DECK_CONFIG_ID = "00000000-0000-7000-8000-000000000001";

export const DEFAULT_DECK_CONFIG: DeckConfig = {
  id: DEFAULT_DECK_CONFIG_ID,
  newPerDay: 20,
  reviewsPerDay: 200,
  learningSteps: ["1m", "10m"],
  relearningSteps: ["10m"],
  desiredRetention: 0.9,
  maximumInterval: 36500,
  burySiblings: true,
  dayStartHour: 4,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
};
