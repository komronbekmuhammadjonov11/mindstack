import type { Stats } from "./use-stats";

export type AchievementKind = "reviews" | "streak" | "learned";

export interface Achievement {
  kind: AchievementKind;
  goal: number;
  progress: number;
  unlocked: boolean;
}

const GOALS: Record<AchievementKind, readonly number[]> = {
  reviews: [1, 100, 1000, 10_000],
  streak: [3, 7, 30, 100],
  learned: [10, 100, 500, 2000],
};

/** Milestones worked out from the statistics, so there is nothing extra to store or sync. */
export function achievementsOf(stats: Stats, streak: number): Achievement[] {
  const values: Record<AchievementKind, number> = {
    reviews: stats.allTimeReviews,
    streak: Math.max(stats.bestStreak, streak),
    learned: stats.states.learned,
  };
  return (Object.keys(GOALS) as AchievementKind[]).flatMap((kind) =>
    GOALS[kind].map((goal) => ({
      kind,
      goal,
      progress: Math.min(values[kind], goal),
      unlocked: values[kind] >= goal,
    })),
  );
}
