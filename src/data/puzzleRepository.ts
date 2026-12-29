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
