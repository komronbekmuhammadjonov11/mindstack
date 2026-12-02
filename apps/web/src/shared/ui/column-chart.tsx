import { useState } from "react";
import { cn } from "@/shared/lib/utils";

export interface ColumnDatum {
  key: string | number;
  /** Shown in the tooltip and the table view, e.g. a full date. */
  label: string;
  value: number;
}

interface ColumnChartProps {
  data: readonly ColumnDatum[];
  /** Names the chart for screen readers and heads the table view. */
  title: string;
  formatValue: (value: number) => string;
  /** Shown above the chart when no column is hovered or focused. */
  summary: string;
  /** Labels under the first and last columns. */
  startLabel: string;
  endLabel: string;
  className?: string;
}

/**
 * One series of columns: 2px apart, rounded at the data end, square at the baseline, at most
 * 24px wide. Hover or keyboard focus shows a column's value in the line above the chart.
 */
export function ColumnChart({
  data,
  title,
  formatValue,
  summary,
  startLabel,
  endLabel,
  className,
}: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((datum) => datum.value));
  const focused = active === null ? null : data[active];

  return (
    <figure className={cn("grid gap-2", className)}>
      <p aria-live="polite" className="h-5 text-sm text-muted-foreground">
        {focused ? (
          <>
            <span className="font-medium text-foreground">{formatValue(focused.value)}</span> ·{" "}
            {focused.label}
          </>
        ) : (
          summary
        )}
      </p>
      <div className="relative">
        {/* A recessive hairline at the top value, labelled, instead of a y-axis. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-border" />
        <span className="pointer-events-none absolute -top-2.5 right-0 bg-card pl-1 text-xs text-muted-foreground tabular-nums">
          {max}
        </span>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form; this groups a chart's columns */}
        <div
          role="group"
          aria-label={title}
          className="flex h-36 items-end gap-[2px] border-b border-border"
          onMouseLeave={() => setActive(null)}
        >
          {data.map((datum, index) => (
            <button
              key={datum.key}
              type="button"
              aria-label={`${datum.label}: ${formatValue(datum.value)}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(index)}
              // The whole slot is the hit target, not just the (possibly tiny) column.
              className="group flex h-full min-w-0 flex-1 items-end justify-center outline-none"
            >
              <span
                className={cn(
                  "w-full max-w-6 rounded-t-[4px] bg-primary transition-opacity group-focus-visible:ring-2 group-focus-visible:ring-ring",
                  active !== null && active !== index && "opacity-40",
                )}
                style={{ height: `${(datum.value / max) * 100}%` }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((datum) => (
            <tr key={datum.key}>
              <th scope="row">{datum.label}</th>
              <td>{formatValue(datum.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
