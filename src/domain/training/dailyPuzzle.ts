import { useSyncExternalStore } from "react";
import type { Puzzle, PuzzleBook } from "@/content/puzzles";
import { todayKey } from "@/domain/progression/leveling";

/** The puzzle of the day: one list in a fixed order, the same for everybody. It starts again when all have had their day. */
const DONE_KEY = "rang-daily-puzzle";
export const DAILY_PUZZLE_BONUS = 20; // coins

export function dailyPuzzle({ daily }: PuzzleBook, date: string = todayKey()): Puzzle {
  return daily[(Date.parse(`${date}T00:00Z`) / 86_400_000) % daily.length];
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
