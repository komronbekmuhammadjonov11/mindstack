import { studyDayStart } from "@flashcard/srs";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useStreak } from "@/entities/card";
import { useDeckConfig } from "@/entities/deck-config";
import { useNow } from "@/shared/lib/use-now";
import { CalendarHeatmap } from "@/shared/ui/calendar-heatmap";
import { ColumnChart } from "@/shared/ui/column-chart";
import { PageContent } from "@/shared/ui/page-content";
import { SegmentedBar } from "@/shared/ui/segmented-bar";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";
import { achievementsOf } from "../model/achievements";
import { useStats } from "../model/use-stats";
import { AchievementGrid } from "./achievement-grid";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 rounded-3xl border bg-card p-4 shadow-xs sm:p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5 rounded-2xl border bg-card px-4 py-3 shadow-xs">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold">{value}</span>
    </div>
  );
}

export function StatsPage() {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  // Reading the config applies the user's day-start hour before "today" is worked out.
  useDeckConfig();
  const today = studyDayStart(now);
  const stats = useStats(today);
  const streak = useStreak(today);
  const locale = i18n.language;

  const shortDate = (day: number) =>
    new Date(day).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const longDate = (day: number) =>
    new Date(day).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long" });
  const month = (day: number) => new Date(day).toLocaleDateString(locale, { month: "short" });
  const cards = (value: number) => t("stats.cards", { count: value });
  const sum = (values: { value: number }[]) =>
    values.reduce((total, entry) => total + entry.value, 0);

  return (
    <>
      <TopBar
        start={
          <Link to="/" aria-label={t("nav.learn")} className={topBarIconClass}>
            <ArrowLeft />
          </Link>
        }
        title={t("stats.title")}
      />
      {stats && (
        <PageContent className="grid gap-4">
          <div className="grid grid-cols-2 gap-2.5">
            <Tile label={t("stats.streak")} value={t("stats.days", { count: streak })} />
            <Tile label={t("stats.today")} value={cards(stats.reviewedToday)} />
            <Tile
              label={t("stats.retention")}
              value={stats.retention === null ? "—" : `${Math.round(stats.retention * 100)}%`}
            />
            <Tile label={t("stats.allTime")} value={stats.allTimeReviews.toLocaleString(locale)} />
          </div>

          <Card title={t("stats.activity")}>
            <CalendarHeatmap
              days={stats.year}
              title={t("stats.activity")}
              formatDay={longDate}
              formatValue={cards}
              formatMonth={month}
              lessLabel={t("stats.less")}
              moreLabel={t("stats.more")}
              summary={t("stats.yearSummary", {
                count: sum(stats.year),
                days: stats.year.filter((entry) => entry.value > 0).length,
              })}
            />
          </Card>

          <Card title={t("stats.last30")}>
            <ColumnChart
              data={stats.last30.map((entry) => ({
                key: entry.day,
                label: longDate(entry.day),
                value: entry.value,
              }))}
              title={t("stats.last30")}
              formatValue={cards}
              summary={t("stats.last30Summary", {
                count: sum(stats.last30),
                minutes: stats.minutesToday,
              })}
              startLabel={shortDate(stats.last30[0]?.day ?? today)}
              endLabel={t("stats.todayShort")}
            />
          </Card>

          <Card title={t("stats.next30")}>
            <ColumnChart
              data={stats.next30.map((entry) => ({
                key: entry.day,
                label: longDate(entry.day),
                value: entry.value,
              }))}
              title={t("stats.next30")}
              formatValue={cards}
              summary={t("stats.next30Summary", { count: stats.next30[1]?.value ?? 0 })}
              startLabel={t("stats.todayShort")}
              endLabel={shortDate(stats.next30.at(-1)?.day ?? today)}
            />
          </Card>

          <Card title={t("stats.cardStates")}>
            <SegmentedBar
              title={t("stats.cardStates")}
              segments={[
                {
                  key: "new",
                  label: t("queue.new"),
                  value: stats.states.new,
                  color: "var(--color-sky-500)",
                },
                {
                  key: "learning",
                  label: t("queue.learning"),
                  value: stats.states.learning,
                  color: "var(--color-rose-500)",
                },
                {
                  key: "learned",
                  label: t("learn.learned"),
                  value: stats.states.learned,
                  color: "var(--color-emerald-600)",
                },
              ]}
            />
          </Card>

          <Card title={t("achievements.title")}>
            <AchievementGrid achievements={achievementsOf(stats, streak)} />
          </Card>
        </PageContent>
      )}
    </>
  );
}
