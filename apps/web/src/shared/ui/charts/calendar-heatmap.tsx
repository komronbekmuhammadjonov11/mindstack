import { useEffect, useRef, useState } from "react";

export interface HeatmapDay {
  /** Start of the day, in ms. */
  day: number;
  value: number;
}

interface CalendarHeatmapProps {
  /** Oldest first, one entry per day, ending today. */
  days: readonly HeatmapDay[];
  title: string;
  formatDay: (day: number) => string;
  formatValue: (value: number) => string;
  formatMonth: (day: number) => string;
  lessLabel: string;
  moreLabel: string;
  summary: string;
}

/** Steps of the accent colour, mixed into the card surface: one hue, light to dark. */
const LEVELS = [0, 30, 55, 80, 100];

function levelOf(value: number, max: number): number {
  if (value <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((value / max) * 4)));
}

function cellColor(level: number): string {
  return level === 0
    ? "var(--muted)"
    : `color-mix(in oklch, var(--primary) ${LEVELS[level]}%, var(--card))`;
}

/** A year of days as a grid of weeks (Monday on top), scrolled to the most recent week. */
export function CalendarHeatmap(props: CalendarHeatmapProps) {
  const { days, title, formatDay, formatValue, formatMonth, lessLabel, moreLabel, summary } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<HeatmapDay | null>(null);
  const max = Math.max(1, ...days.map((entry) => entry.value));

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  // Pad the start so the first column begins on a Monday.
  const firstWeekday = days[0] ? (new Date(days[0].day).getDay() + 6) % 7 : 0;
  const cells: (HeatmapDay | null)[] = [...Array<null>(firstWeekday).fill(null), ...days];
  const weeks: (HeatmapDay | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

  return (
    <figure className="grid gap-2">
      <p aria-live="polite" className="h-5 text-sm text-muted-foreground">
        {active ? (
          <>
            <span className="font-medium text-foreground">{formatValue(active.value)}</span> ·{" "}
            {formatDay(active.day)}
          </>
        ) : (
          summary
        )}
      </p>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: clearing the hover readout is cosmetic; keyboard users get it through focus */}
      <div ref={scroller} className="overflow-x-auto pb-1" onMouseLeave={() => setActive(null)}>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form; this groups a chart's cells */}
        <div role="group" aria-label={title} className="inline-flex gap-[2px]">
          {weeks.map((week, column) => {
            const first = week.find(Boolean);
            const previous = weeks[column - 1]?.find(Boolean);
            const newMonth =
              first &&
              (!previous || new Date(first.day).getMonth() !== new Date(previous.day).getMonth());
            return (
              <div key={first?.day ?? `pad-${column}`} className="grid gap-[2px]">
                <span className="h-4 text-[0.65rem] leading-4 whitespace-nowrap text-muted-foreground">
                  {newMonth && first ? formatMonth(first.day) : ""}
                </span>
                {week.map((entry, row) =>
                  entry ? (
                    <button
                      key={entry.day}
                      type="button"
                      aria-label={`${formatDay(entry.day)}: ${formatValue(entry.value)}`}
                      onMouseEnter={() => setActive(entry)}
                      onFocus={() => setActive(entry)}
                      onClick={() => setActive(entry)}
                      className="size-[11px] rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{ background: cellColor(levelOf(entry.value, max)) }}
                    />
                  ) : (
                    // biome-ignore lint/suspicious/noArrayIndexKey: padding cells before the first day never move
                    <span key={`pad-${row}`} className="size-[11px]" />
                  ),
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div
        className="flex items-center justify-end gap-1 text-xs text-muted-foreground"
        aria-hidden
      >
        {lessLabel}
        {LEVELS.map((percent, level) => (
          <span
            key={percent}
            className="size-[11px] rounded-[2px]"
            style={{ background: cellColor(level) }}
          />
        ))}
        {moreLabel}
      </div>
    </figure>
  );
}
