import type { Locale } from "@flashcard/shared";
import { CHEMICAL_ELEMENTS } from "../content/chemical-elements";
import { COMMON_WORDS } from "../content/common-words";
import { ENGLISH_WORDS } from "../content/english-words";
import { IRREGULAR_VERBS } from "../content/irregular-verbs";
import { WORLD_CAPITALS } from "../content/world-capitals";

export interface StarterCard {
  front: string;
  back: string;
  description: string;
}

export type StarterDeckId =
  | "englishWords"
  | "irregularVerbs"
  | "russianWords"
  | "uzbekWords"
  | "worldCapitals"
  | "chemicalElements";

export interface StarterDeck {
  id: StarterDeckId;
  /** Interface languages the deck is offered in. */
  locales: readonly Locale[];
  /** Languages for reading the card aloud. */
  frontLang: string | null;
  backLang: (locale: Locale) => string | null;
  cards: (locale: Locale) => StarterCard[];
}

const SPEECH: Record<Locale, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
const ALL: readonly Locale[] = ["uz", "ru", "en"];
const COLUMN: Record<Locale, number> = { uz: 0, ru: 1, en: 2 };

const card = (front: string, back: string, description = ""): StarterCard => ({
  front,
  back,
  description,
});

const ATOMIC_NUMBER: Record<Locale, string> = {
  uz: "Atom raqami",
  ru: "Атомный номер",
  en: "Atomic number",
};

export const STARTER_DECKS: readonly StarterDeck[] = [
  {
    id: "englishWords",
    locales: ["uz", "ru"],
    frontLang: SPEECH.en,
    backLang: (locale) => SPEECH[locale],
    cards: (locale) => ENGLISH_WORDS.map(([en, uz, ru]) => card(en, locale === "ru" ? ru : uz)),
  },
  {
    id: "irregularVerbs",
    locales: ALL,
    frontLang: SPEECH.en,
    backLang: () => SPEECH.en,
    cards: (locale) =>
      IRREGULAR_VERBS.map(([base, past, participle, uz, ru]) =>
        card(base, `${past} · ${participle}`, locale === "en" ? "" : locale === "ru" ? ru : uz),
      ),
  },
  {
    id: "russianWords",
    locales: ["uz"],
    frontLang: SPEECH.ru,
    backLang: () => SPEECH.uz,
    cards: () => COMMON_WORDS.map(([uz, ru]) => card(ru, uz)),
  },
  {
    id: "uzbekWords",
    locales: ["ru", "en"],
    frontLang: SPEECH.uz,
    backLang: (locale) => SPEECH[locale],
    cards: (locale) => COMMON_WORDS.map((row) => card(row[0], row[COLUMN[locale]] ?? row[2])),
  },
  {
    id: "worldCapitals",
    locales: ALL,
    frontLang: null,
    backLang: () => null,
    cards: (locale) =>
      WORLD_CAPITALS.map((row) => {
        const at = COLUMN[locale] * 2;
        return card(row[at] ?? row[0], row[at + 1] ?? row[1]);
      }),
  },
  {
    id: "chemicalElements",
    locales: ALL,
    frontLang: null,
    backLang: () => null,
    cards: (locale) =>
      CHEMICAL_ELEMENTS.map((row) =>
        card(row[0], row[2 + COLUMN[locale]] ?? row[4], `${ATOMIC_NUMBER[locale]}: ${row[1]}`),
      ),
  },
];
