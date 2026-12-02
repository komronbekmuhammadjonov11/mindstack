import { isLocale, LOCALE_NAMES, LOCALES, type Locale } from "@flashcard/shared";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { setLocale } from "@/shared/i18n";

export function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const current = isLocale(i18n.language) ? i18n.language : undefined;

  async function handleSelect(locale: Locale) {
    try {
      await setLocale(locale);
    } catch {
      // A language other than the default is fetched on demand, which can fail without a connection.
      toast.error(t("settings.languageError"));
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("settings.language")}
      className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
    >
      {LOCALES.map((locale) => (
        // biome-ignore lint/a11y/useSemanticElements: a button with a role is simpler than restyling a radio input into a button
        <button
          key={locale}
          type="button"
          role="radio"
          aria-checked={locale === current}
          // Each name is written in its own language, so mark it for screen readers.
          lang={locale}
          onClick={() => void handleSelect(locale)}
          className="flex h-11 items-center justify-center rounded-lg text-sm font-medium text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-sm"
        >
          {LOCALE_NAMES[locale]}
        </button>
      ))}
    </div>
  );
}
