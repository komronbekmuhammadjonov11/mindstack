import { studyDayStart } from "@flashcard/srs";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/shared/db";

/** A year is enough history for any realistic streak, and keeps the query small. */
const LOOKBACK_MS = 400 * 86_400_000;

/**
 * Days in a row with at least one review. Today counts once studied; until then the streak
 * from yesterday still stands, so it does not look broken first thing in the morning.
 */
export function useStreak(dayStart: number): number {
  return (
    useLiveQuery(async () => {
      const days = new Set<number>();
      await db.reviewLogs
        .where("reviewedAt")
        .aboveOrEqual(dayStart - LOOKBACK_MS)
        .each((log) => {
          days.add(studyDayStart(log.reviewedAt));
        });
      let day = days.has(dayStart) ? dayStart : studyDayStart(dayStart - 1);
      let streak = 0;
      while (days.has(day)) {
        streak++;
        day = studyDayStart(day - 1);
      }
      return streak;
    }, [dayStart]) ?? 0
  );
}
