import type { AcademyState } from "@/domain/academy/progression";
import { tierProgress, bossStatus, academyProgress } from "@/domain/academy/progression";

/**
 * Achievement registry — each entry computes its own unlock + progress from the
 * player's stats so the badge shelf and the detail modal stay in sync. Pure and
 * testable. `progress` is {current, target}; unlocked when current >= target.
 */
export interface AchievementStats {
  wins: number;
  solved: number;
  /** The longest run of days ever: a badge that was earned stays earned. */
  bestRun: number;
  /** Puzzles that came out right at the first try. */
  firstTries: number;
  academy: AcademyState;
}

export interface AchievementDef {
  id: string;
  name: string;
  /** Its picture among the objects of the art. */
  icon: string;
  /** One-line "how to unlock" copy. */
  description: string;
  /** Coins granted when the achievement is claimed (default 30). */
  coinReward?: number;
  progress: (s: AchievementStats) => { current: number; target: number };
}

export interface AchievementView extends AchievementDef {
  current: number;
  target: number;
  unlocked: boolean;
  pct: number;
  coins: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-win",
    name: "First Win",
    icon: "trophy",
    description: "Win a match.",
    progress: (s) => ({ current: Math.min(s.wins, 1), target: 1 }),
  },
  {
    id: "puzzle-master",
    name: "Puzzle Master",
    icon: "puzzle",
    description: "Solve 10 puzzles.",
    progress: (s) => ({ current: Math.min(s.solved, 10), target: 10 }),
  },
  {
    id: "tactics-fan",
    name: "Tactics Fan",
    icon: "target",
    description: "Solve 25 puzzles at the first try.",
    progress: (s) => ({ current: Math.min(s.firstTries, 25), target: 25 }),
  },
  {
    id: "weekly-warrior",
    name: "Weekly Warrior",
    icon: "flame",
    description: "Reach a run of 7 days. Learn, solve or play to keep it going.",
    progress: (s) => ({ current: Math.min(s.bestRun, 7), target: 7 }),
  },
  {
    id: "foundations",
    name: "Foundations",
    icon: "shield",
    description: "Finish every lesson of the Foundations.",
    progress: (s) => {
      const t0 = tierProgress(0, s.academy);
      return { current: t0.done, target: t0.total };
    },
  },
  {
    id: "first-trial",
    name: "Trial Champion",
    icon: "medal",
    description: "Pass the Foundations trial.",
    progress: (s) => ({ current: bossStatus("tier-0", s.academy) === "completed" ? 1 : 0, target: 1 }),
  },
  {
    id: "tactician",
    name: "Tactician",
    icon: "swords",
    description: "Pass the Tactics trial.",
    progress: (s) => ({ current: bossStatus("tier-1", s.academy) === "completed" ? 1 : 0, target: 1 }),
  },
  {
    id: "scholar",
    name: "Scholar",
    icon: "scroll",
    description: "Finish half of all lessons.",
    progress: (s) => {
      const a = academyProgress(s.academy);
      return { current: a.done, target: Math.ceil(a.total / 2) };
    },
  },
];

/** Resolve every achievement against the player's stats. One whose coins were taken stays, even if it took less then. */
export function achievementViews(stats: AchievementStats, claimed: Record<string, true>): AchievementView[] {
  return ACHIEVEMENTS.map((a) => {
    const { current, target } = a.progress(stats);
    const unlocked = current >= target || Boolean(claimed[`ach-${a.id}`]);
    return { ...a, current, target, unlocked, pct: target ? Math.min(1, current / target) : 0, coins: a.coinReward ?? 30 };
  });
}
