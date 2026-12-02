/** Interface languages. The first entry of the UI pickers follows this order. */
export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Shown until the user picks a language, and used when a translation is missing. */
export const DEFAULT_LOCALE = "uz" satisfies Locale;

/** Each language's own name, for language pickers. Never translated. */
export const LOCALE_NAMES: Record<Locale, string> = {
  uz: "O'zbekcha",
  ru: "Русский",
  en: "English",
};

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}
