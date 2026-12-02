import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LanguagePicker } from "@/features/settings/switch-language";
import { ModePicker, PalettePicker } from "@/features/settings/switch-theme";
import { StudySettingsForm } from "@/features/study/update-settings";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar } from "@/shared/ui/top-bar";
import { AccountSection } from "./account-section";
import { DataSection } from "./data-section";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="px-1 text-sm font-semibold text-muted-foreground uppercase">{title}</h2>
      <div className="grid gap-5 rounded-3xl border bg-card p-4 shadow-xs sm:p-5">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <>
      <TopBar title={t("settings.title")} />
      <PageContent className="grid gap-6">
        <Section title={t("account.title")}>
          <AccountSection />
        </Section>
        <Section title={t("settings.study")}>
          <StudySettingsForm />
        </Section>
        <Section title={t("settings.appearance")}>
          <div className="grid gap-2">
            <h3 className="text-sm font-medium">{t("settings.mode")}</h3>
            <ModePicker />
          </div>
          <div className="grid gap-2">
            <h3 className="text-sm font-medium">{t("settings.color")}</h3>
            <PalettePicker />
          </div>
        </Section>
        <Section title={t("settings.language")}>
          <LanguagePicker />
        </Section>
        <Section title={t("data.title")}>
          <DataSection />
        </Section>
      </PageContent>
    </>
  );
}
