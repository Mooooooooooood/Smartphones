import type { PuzzleTheme } from "@/content/puzzles";
import type { Task } from "@/domain/training/task";
import type { BuddyPiece } from "@/lib/playerIdentity";

/** Somebody explains it, a board shows it, the player does it. */
export type Step =
  | { kind: "talk"; title: string; text: string }
  /** `line`: moves that play by themselves. */
  | { kind: "demo"; ask: string; fen: string; show?: string[]; line?: string[]; note: string }
  | Task;

export interface Lesson {
  id: string;
  tier: number;
  /** Counted from 1 in every world. */
  order: number;
  title: string;
  /** The character who teaches it, by piece. */
  guide: BuddyPiece;
  xpReward: number;
  /** Puzzles to practise it with. */
  theme?: PuzzleTheme;
  /** What comes before the small game of `domain/academy/drills.ts`. */
  steps: Step[];
}

export const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";
export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** The lessons of one world, in their order. */
export const world = (tier: number, xpReward: number, lessons: (Omit<Lesson, "tier" | "order" | "xpReward"> & { xpReward?: number })[]): Lesson[] =>
  lessons.map((l, i) => ({ tier, order: i + 1, xpReward, ...l }));
