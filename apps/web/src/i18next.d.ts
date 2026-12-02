import "i18next";
import type { Messages } from "@/lib/i18n";

// Makes t("...") keys type-checked against the default locale file.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: Messages };
  }
}
