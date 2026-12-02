import { useTranslation } from "react-i18next";
import { LanguagePicker } from "@/features/switch-language";
import { ModePicker, PalettePicker } from "@/features/switch-theme";
import { StudySettingsForm } from "@/features/update-study-settings";

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
      </header>

      <div className="grid gap-4">
        <section className="grid gap-6 rounded-2xl border bg-card p-4 md:p-6">
          <h2 className="text-lg font-semibold">{t("settings.appearance")}</h2>
          <div className="grid gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">{t("settings.mode")}</h3>
            <ModePicker />
          </div>
          <div className="grid gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">{t("settings.color")}</h3>
            <PalettePicker />
          </div>
        </section>

        <section className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
          <h2 className="text-lg font-semibold">{t("settings.study")}</h2>
          <StudySettingsForm />
        </section>

        <section className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
          <h2 className="text-lg font-semibold">{t("settings.language")}</h2>
          <LanguagePicker />
        </section>
      </div>
    </>
  );
}
