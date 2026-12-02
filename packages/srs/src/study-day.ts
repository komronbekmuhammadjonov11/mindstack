/** Hour (local time) at which a new study day begins. Late-night study still counts as "today". */
export const DEFAULT_DAY_START_HOUR = 4;

/** Start of the study day that `now` falls in, in local time. */
export function studyDayStart(now: number, dayStartHour = DEFAULT_DAY_START_HOUR): number {
  const date = new Date(now);
  if (date.getHours() < dayStartHour) date.setDate(date.getDate() - 1);
  date.setHours(dayStartHour, 0, 0, 0);
  return date.getTime();
}

/** Start of the next study day. Uses calendar arithmetic, so days that change clocks still line up. */
export function studyDayEnd(now: number, dayStartHour = DEFAULT_DAY_START_HOUR): number {
  const date = new Date(studyDayStart(now, dayStartHour));
  date.setDate(date.getDate() + 1);
  return date.getTime();
}
