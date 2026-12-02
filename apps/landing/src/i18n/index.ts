import { DEFAULT_LOCALE, LOCALES, type Locale } from "@flashcard/shared";
import { createInstance, type TFunction } from "i18next";
import en from "./en.json";
import ru from "./ru.json";
import uz from "./uz.json";

type Messages = typeof uz;

// Typing the map as `Messages` makes a missing key in ru/en a build error.
const resources: Record<Locale, { translation: Messages }> = {
  uz: { translation: uz },
  ru: { translation: ru },
  en: { translation: en },
};

// Runs at build time only: pages are rendered to static HTML, so no i18n code reaches the browser.
const i18n = createInstance();
await i18n.init({
  resources,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: [...LOCALES],
  interpolation: { escapeValue: false },
});

export function getT(locale: Locale): TFunction {
  return i18n.getFixedT(locale);
}

/** The default locale lives at the root; the others get a prefix: "/", "/ru/", "/en/". */
export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}/`;
}
