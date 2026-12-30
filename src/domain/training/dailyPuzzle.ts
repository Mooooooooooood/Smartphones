import { useSyncExternalStore } from "react";
import type { Puzzle, PuzzleBook } from "@/content/puzzles";
import { todayKey } from "@/domain/progression/leveling";

/** The puzzle of the day: a list in a fixed order, which starts again when all have had their day. Beginners have an easier one, until they solve every second of the others. */
const EVEN = 720; // the odds are even here
const DONE_KEY = "rang-daily-puzzle";
export const DAILY_PUZZLE_BONUS = 20; // coins

export function dailyPuzzle({ daily, easyDaily }: PuzzleBook, rating: number, date: string = todayKey()): Puzzle {
  const list = rating < EVEN ? easyDaily : daily;
  return list[(Date.parse(`${date}T00:00Z`) / 86_400_000) % list.length];
}

export function isDailyPuzzleDone(date: string = todayKey()): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(DONE_KEY) === date;
}

export function markDailyPuzzleDone(date: string = todayKey()): void {
  try { localStorage.setItem(DONE_KEY, date); } catch { /* ignore */ }
}

/** SSR-safe reader for the Home card (server renders "not done"). */
export function useDailyPuzzleDone(): boolean {
  return useSyncExternalStore(() => () => {}, () => isDailyPuzzleDone(), () => false);
}
