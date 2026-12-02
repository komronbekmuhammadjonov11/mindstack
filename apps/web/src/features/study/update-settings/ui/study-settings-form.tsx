import type { DeckConfig } from "@flashcard/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { saveDeckConfig, useDeckConfig } from "@/entities/deck-config";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";

const RETENTION_OPTIONS = [0.8, 0.85, 0.9, 0.95] as const;
/** Midnight to noon: later than that would make "today" mostly yesterday. */
const DAY_START_HOURS = Array.from({ length: 13 }, (_, hour) => hour);

/** Daily limits and target retention. Changes save immediately. */
export function StudySettingsForm() {
  const { t } = useTranslation();
  const id = useId();
  const config = useDeckConfig();

  function saveNumber(key: "newPerDay" | "reviewsPerDay", raw: string, max: number) {
    const value = Number.parseInt(raw, 10);
    if (Number.isNaN(value)) return;
    void saveDeckConfig({ [key]: Math.min(max, Math.max(0, value)) } satisfies Partial<DeckConfig>);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-new`}>{t("studySettings.newPerDay")}</Label>
          <Input
            id={`${id}-new`}
            type="number"
            inputMode="numeric"
            min={0}
            max={9999}
            // Uncontrolled with a key, so typing is not interrupted while the value is saved.
            key={`new-${config.newPerDay}`}
            defaultValue={config.newPerDay}
            onBlur={(event) => saveNumber("newPerDay", event.target.value, 9999)}
            className="h-11 text-base"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-reviews`}>{t("studySettings.reviewsPerDay")}</Label>
          <Input
            id={`${id}-reviews`}
            type="number"
            inputMode="numeric"
            min={0}
            max={99999}
            key={`reviews-${config.reviewsPerDay}`}
            defaultValue={config.reviewsPerDay}
            onBlur={(event) => saveNumber("reviewsPerDay", event.target.value, 99999)}
            className="h-11 text-base"
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-day-start`}>{t("studySettings.dayStart")}</Label>
        <NativeSelect
          id={`${id}-day-start`}
          value={String(config.dayStartHour)}
          onChange={(event) => void saveDeckConfig({ dayStartHour: Number(event.target.value) })}
        >
          {DAY_START_HOURS.map((hour) => (
            <option key={hour} value={hour}>
              {`${String(hour).padStart(2, "0")}:00`}
            </option>
          ))}
        </NativeSelect>
        <p className="text-sm text-muted-foreground">{t("studySettings.dayStartHint")}</p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-retention`}>{t("studySettings.retention")}</Label>
        <NativeSelect
          id={`${id}-retention`}
          value={String(config.desiredRetention)}
          onChange={(event) =>
            void saveDeckConfig({ desiredRetention: Number(event.target.value) })
          }
        >
          {RETENTION_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {t("studySettings.retentionOption", { percent: Math.round(value * 100) })}
            </option>
          ))}
        </NativeSelect>
        <p className="text-sm text-muted-foreground">{t("studySettings.retentionHint")}</p>
      </div>
    </div>
  );
}
