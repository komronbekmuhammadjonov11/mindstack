import { CardState, Rating } from "@flashcard/shared";
import { studyDayStart } from "@flashcard/srs";
import { useLiveQuery } from "dexie-react-hooks";
import { countReviewLogs, listLiveCards, listReviewLogsSince } from "@/entities/card";

/** Calendar arithmetic, so days that change clocks still line up. */
export function addDays(dayStart: number, days: number): number {
  const date = new Date(dayStart);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export interface DayValue {
  day: number;
  value: number;
}

export interface Stats {
  /** One entry per day for the last 53 weeks, oldest first. */
  year: DayValue[];
  last30: DayValue[];
  next30: DayValue[];
  reviewedToday: number;
  minutesToday: number;
  /** Share of review-state answers that were not "Again", over 30 days. Null with no reviews. */
  retention: number | null;
  allTimeReviews: number;
  /** Longest run of study days in a row within the last year. */
  bestStreak: number;
  states: { new: number; learning: number; learned: number };
}

export function useStats(today: number): Stats | undefined {
  return useLiveQuery(async () => {
    const yearStart = addDays(today, -370);
    const [logs, cards, allTimeReviews] = await Promise.all([
      listReviewLogsSince(yearStart),
      listLiveCards(),
      countReviewLogs(),
    ]);

    const perDay = new Map<number, number>();
    let msToday = 0;
    let reviewAnswers = 0;
    let reviewCorrect = 0;
    const monthAgo = addDays(today, -29);
    for (const log of logs) {
      const day = studyDayStart(log.reviewedAt);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
      if (day === today) msToday += log.durationMs;
      if (day >= monthAgo && log.stateBefore === CardState.Review) {
        reviewAnswers++;
        if (log.rating !== Rating.Again) reviewCorrect++;
      }
    }

    const due = new Map<number, number>();
    const states = { new: 0, learning: 0, learned: 0 };
    for (const card of cards) {
      if (card.state === CardState.New) {
        states.new++;
        continue;
      }
      if (card.state === CardState.Review) states.learned++;
      else states.learning++;
      // Overdue cards count towards today.
      const day = Math.max(today, studyDayStart(card.due));
      due.set(day, (due.get(day) ?? 0) + 1);
    }

    const series = (from: number, count: number, source: Map<number, number>) =>
      Array.from({ length: count }, (_, index) => {
        const day = addDays(from, index);
        return { day, value: source.get(day) ?? 0 };
      });
    // 53 full weeks ending today, starting on a Monday.
    const weekday = (new Date(today).getDay() + 6) % 7;
    const yearFrom = addDays(today, -(52 * 7 + weekday));

    let bestStreak = 0;
    let run = 0;
    for (let day = studyDayStart(yearStart); day <= today; day = addDays(day, 1)) {
      run = perDay.has(day) ? run + 1 : 0;
      bestStreak = Math.max(bestStreak, run);
    }

    return {
      year: series(yearFrom, 52 * 7 + weekday + 1, perDay),
      last30: series(monthAgo, 30, perDay),
      next30: series(today, 30, due),
      reviewedToday: perDay.get(today) ?? 0,
      minutesToday: Math.round(msToday / 60_000),
      retention: reviewAnswers ? reviewCorrect / reviewAnswers : null,
      allTimeReviews,
      bestStreak,
      states,
    };
  }, [today]);
}
