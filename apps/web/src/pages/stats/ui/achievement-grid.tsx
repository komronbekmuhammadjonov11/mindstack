import { Flame, GraduationCap, Repeat } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";
import type { Achievement, AchievementKind } from "../model/achievements";

const ICONS: Record<AchievementKind, typeof Flame> = {
  reviews: Repeat,
  streak: Flame,
  learned: GraduationCap,
};

/** Unlocked milestones in colour; locked ones grey, with how far along they are. */
export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
  const { t, i18n } = useTranslation();
  const number = (value: number) => value.toLocaleString(i18n.language);
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {achievements.map((achievement) => {
        const Icon = ICONS[achievement.kind];
        return (
          <li
            key={`${achievement.kind}-${achievement.goal}`}
            className={cn(
              "grid justify-items-center gap-1.5 rounded-2xl border px-2 py-3 text-center",
              !achievement.unlocked && "bg-muted/40",
            )}
          >
            <span
              className={cn(
                "flex size-11 items-center justify-center rounded-full",
                achievement.unlocked
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-5" />
            </span>
            <span className="text-sm leading-tight font-medium">
              {t(`achievements.${achievement.kind}`, {
                count: achievement.goal,
                formatted: number(achievement.goal),
              })}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {achievement.unlocked
                ? t("achievements.unlocked")
                : `${number(achievement.progress)} / ${number(achievement.goal)}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
