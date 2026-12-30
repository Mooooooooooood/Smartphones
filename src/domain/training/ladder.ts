import type { Puzzle } from "@/content/puzzles";

/** The puzzle rating: its tiers, and which puzzles a player climbs on. */

export type LadderHue = "gray" | "green" | "blue" | "purple" | "gold" | "red";

export interface RatingTier {
  title: string;
  /** Inclusive lower bound. */
  min: number;
  hue: LadderHue;
}

/** Ascending tiers. The last tier has no upper bound. */
export const RATING_TIERS: RatingTier[] = [
  { title: "Novice", min: 0, hue: "gray" },
  { title: "Apprentice", min: 600, hue: "green" },
  { title: "Adept", min: 900, hue: "blue" },
  { title: "Expert", min: 1200, hue: "purple" },
  { title: "Master", min: 1500, hue: "gold" },
  { title: "Grandmaster", min: 1800, hue: "red" },
];

export interface TierInfo {
  title: string;
  hue: LadderHue;
  index: number;
  min: number;
  /** Next tier's lower bound, or null at the top. */
  nextMin: number | null;
  nextTitle: string | null;
  /** 0..1 progress toward the next tier (1 at the top tier). */
  progress: number;
  /** Rating points still needed to reach the next tier (0 at the top). */
  toNext: number;
}

/** Resolve a rating to its tier + progress toward the next tier. */
export function ratingTier(rating: number): TierInfo {
  let index = 0;
  for (let i = 0; i < RATING_TIERS.length; i++) {
    if (rating >= RATING_TIERS[i].min) index = i;
  }
  const tier = RATING_TIERS[index];
  const next = RATING_TIERS[index + 1] ?? null;
  const nextMin = next ? next.min : null;
  const progress = next ? Math.max(0, Math.min(1, (rating - tier.min) / (next.min - tier.min))) : 1;
  return {
    title: tier.title,
    hue: tier.hue,
    index,
    min: tier.min,
    nextMin,
    nextTitle: next ? next.title : null,
    progress,
    toNext: next ? Math.max(0, next.min - rating) : 0,
  };
}

/** How far below the player each puzzle of a set lies: a gentle start, one hard nut near the end, and a last one that comes easily. About eight in ten go right. */
const AIMS = [-300, -280, -250, -220, -200, -170, -140, -70, -220, -300];

/** Ten puzzles for this player: for every step of the climb the nearest one never tried. Only when none is left, old ones again. */
export function climbSet(puzzles: Puzzle[], rating: number, attempted: Record<string, unknown>): Puzzle[] {
  const fresh = puzzles.filter((p) => !attempted[p.id]);
  const old = puzzles.filter((p) => attempted[p.id]);
  return AIMS.flatMap((aim) => {
    const from = fresh.length ? fresh : old;
    if (!from.length) return [];
    let best = 0;
    from.forEach((p, i) => { if (Math.abs(p.rating - rating - aim) < Math.abs(from[best].rating - rating - aim)) best = i; });
    return from.splice(best, 1);
  });
}
