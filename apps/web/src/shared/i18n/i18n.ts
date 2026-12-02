import { DEFAULT_LOCALE, isLocale, type Locale } from "@flashcard/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import defaultMessages from "./locales/uz.json";

export type Messages = typeof defaultMessages;

// This key must match the inline script in index.html.
const STORAGE_KEY = "fc-lang";

// The default language ships in the main bundle; the others are fetched only when selected.
// Typing the loaders as `Messages` makes a missing key in ru/en a compile error.
const loaders: Record<
  Exclude<Locale, typeof DEFAULT_LOCALE>,
  () => Promise<{ default: Messages }>
> = {
  ru: () => import("./locales/ru.json"),
  en: () => import("./locales/en.json"),
};

function readStoredLocale(): Locale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

async function loadMessages(locale: Locale): Promise<void> {
  if (locale === DEFAULT_LOCALE || i18n.hasResourceBundle(locale, "translation")) return;
  const messages = await loaders[locale]();
  i18n.addResourceBundle(locale, "translation", messages.default);
}

/** Called once at startup, before the first render. */
export async function initI18n(): Promise<void> {
  const locale = readStoredLocale();
  await i18n.use(initReactI18next).init({
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    resources: { [DEFAULT_LOCALE]: { translation: defaultMessages } },
    // React already escapes interpolated values.
    interpolation: { escapeValue: false },
  });
  await loadMessages(locale);
  document.documentElement.lang = locale;
}

export async function setLocale(locale: Locale): Promise<void> {
  await loadMessages(locale);
  await i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable in private mode: the choice still applies for this session.
  }
}
