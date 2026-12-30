import { BOSSES, type BossChallenge } from "./boss";
import type { Lesson } from "./lesson";
import { FOUNDATIONS } from "./tier0";
import { TACTICS } from "./tier1";
import { STRATEGY } from "./tier2";
import { ENDGAMES } from "./tier3";

export { bossById, BOSSES, type BossChallenge } from "./boss";
export type { Lesson, Step } from "./lesson";

export interface TierMeta {
  tier: number;
  title: string;
  lessons: Lesson[];
  /** The trial that opens the next world. */
  boss: BossChallenge;
}

/** The four worlds of the Academy, in their order. */
export const TIERS: TierMeta[] = [
  { tier: 0, title: "Foundations", lessons: FOUNDATIONS, boss: BOSSES[0] },
  { tier: 1, title: "Tactics", lessons: TACTICS, boss: BOSSES[1] },
  { tier: 2, title: "Strategy", lessons: STRATEGY, boss: BOSSES[2] },
  { tier: 3, title: "Endgames", lessons: ENDGAMES, boss: BOSSES[3] },
];

/** Every lesson of every world, in the order they are learned. */
export const ALL_LESSONS: Lesson[] = TIERS.flatMap((t) => t.lessons);

export const lessonById = (id: string) => ALL_LESSONS.find((l) => l.id === id);
export const tierMeta = (tier: number) => TIERS.find((t) => t.tier === tier);
export const lessonsForTier = (tier: number) => tierMeta(tier)?.lessons ?? [];
