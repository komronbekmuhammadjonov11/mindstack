export type IntervalUnit = "minute" | "hour" | "day" | "month" | "year";

export interface Interval {
  value: number;
  unit: IntervalUnit;
}

/**
 * Breaks an interval down to its largest sensible unit, for the labels on the rating buttons.
 * Returns data rather than text so the UI can translate the unit ("10 min", "10 daq", "10 мин").
 */
export function describeInterval(fromMs: number, toMs: number): Interval {
  const minutes = Math.max(1, Math.round((toMs - fromMs) / 60_000));
  if (minutes < 60) return { value: minutes, unit: "minute" };
  const hours = Math.round(minutes / 60);
  if (hours < 24) return { value: hours, unit: "hour" };
  const days = Math.round(hours / 24);
  if (days < 30) return { value: days, unit: "day" };
  if (days < 365) return { value: Math.round(days / 30), unit: "month" };
  return { value: Math.round((days / 365) * 10) / 10, unit: "year" };
}
