import type { Card, ReviewLog } from "@flashcard/shared";
import { db, isLive } from "@/shared/db";

export interface StudyData {
  cards: Card[];
  /** Reviews since the start of the current study day. */
  todayLogs: ReviewLog[];
}

/** Everything the study queue needs, read in one transaction so the two lists agree. */
export async function loadStudyData(dayStart: number): Promise<StudyData> {
  return db.transaction("r", db.cards, db.reviewLogs, async () => {
    const [cards, todayLogs] = await Promise.all([
      db.cards.filter(isLive).toArray(),
      db.reviewLogs.where("reviewedAt").aboveOrEqual(dayStart).toArray(),
    ]);
    return { cards, todayLogs };
  });
}
