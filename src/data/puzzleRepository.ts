import { getDb, save, type PuzzleAttemptRow } from "./db";

/** Append a puzzle attempt to the history. */
export const savePuzzleAttempt = (row: PuzzleAttemptRow) => save(() => getDb().puzzleAttempts.add(row));

/** All puzzle attempts, newest first. */
export async function loadPuzzleAttempts(): Promise<PuzzleAttemptRow[]> {
  try {
    const rows = await getDb().puzzleAttempts.orderBy("attemptedAt").toArray();
    return rows.reverse();
  } catch {
    return [];
  }
}

/** How many puzzles came out right at the first try. */
export async function countFirstTries(): Promise<number> {
  const first = new Map((await loadPuzzleAttempts()).map((a) => [a.puzzleId, a.correct])); // newest first, so the oldest stays
  return [...first.values()].filter(Boolean).length;
}
