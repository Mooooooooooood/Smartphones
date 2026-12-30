import { create } from "zustand";
import type { PieceSymbol, Square } from "chess.js";
import { BEGINNER_PUZZLES, type PuzzleTheme } from "@/content/puzzles/beginner";
import { evaluateMove, fenAfterUci, isCorrectMove } from "@/domain/puzzles/puzzleEngine";
import { DAILY_PUZZLE_BONUS, dailyPuzzleId, isDailyPuzzleDone, markDailyPuzzleDone } from "@/domain/training/dailyPuzzle";
import { climbQueue } from "@/domain/training/ladder";
import { loadDueReviewIds, recordReviewResult } from "@/domain/training/reviewSession";
import { useProfileStore, type PuzzleResult } from "@/state/profileStore";

export type PuzzleMode = "climb" | "practice" | "daily" | "review";
const SET = 10; // about five minutes, then a natural place to stop

interface PuzzleState {
  mode: PuzzleMode;
  /** The puzzles of this set; null until they are chosen. */
  queue: string[] | null;
  index: number;
  /** Whether the first try was right, for every puzzle so far. */
  tries: boolean[];
  ratingAtStart: number;

  /** The position on the board; differs from the puzzle's once it is solved. */
  fen: string;
  last: { from: string; to: string } | null;
  status: "idle" | "wrong" | "correct";
  /** Where the last wrong move went. */
  missedTo: string | null;
  hinted: boolean;
  result: PuzzleResult | null;
  bonus: number;

  start: (mode: PuzzleMode, theme?: PuzzleTheme) => Promise<void>;
  /** False sends the piece back. */
  submitMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  showHint: () => void;
  next: () => void;
}

export const puzzleById = (id: string) => BEGINNER_PUZZLES.find((p) => p.id === id)!;
const fresh = (id: string | undefined) => ({ fen: id ? puzzleById(id).fen : "", last: null, status: "idle" as const, missedTo: null, hinted: false, result: null, bonus: 0 });

let runs = 0;
export const usePuzzleStore = create<PuzzleState>((set, get) => ({
  mode: "climb",
  queue: null,
  index: 0,
  tries: [],
  ratingAtStart: 0,
  ...fresh(undefined),

  start: async (mode, theme) => {
    const run = ++runs;
    set({ mode, queue: null, index: 0, tries: [] });
    await useProfileStore.getState().hydrate();
    const { puzzleRating: rating, solvedPuzzleIds: solved } = useProfileStore.getState();
    const queue = mode === "daily" ? [dailyPuzzleId()]
      : mode === "review" ? (await loadDueReviewIds()).slice(0, SET)
      : climbQueue(theme ? BEGINNER_PUZZLES.filter((p) => p.theme === theme) : BEGINNER_PUZZLES, { rating, solved }).slice(0, SET);
    if (run === runs) set({ queue, ratingAtStart: rating, ...fresh(queue[0]) });
  },

  submitMove: (from, to, promotion = "q") => {
    const { queue, index, status, tries, mode } = get();
    if (status === "correct" || !queue?.[index]) return false;
    const puzzle = puzzleById(queue[index]);
    const { uci } = evaluateMove(puzzle.fen, from, to, promotion);
    if (!uci) return false;
    const correct = isCorrectMove(uci, puzzle.correctUci);
    void useProfileStore.getState().recordPuzzleResult({
      puzzleId: puzzle.id,
      theme: puzzle.theme,
      puzzleRating: puzzle.rating,
      correct,
      attemptedMove: uci,
      correctMove: puzzle.correctUci,
      xpReward: puzzle.xpReward,
    }).then((result) => { if (correct && get().index === index) set({ result }); });

    if (tries.length === index) set({ tries: [...tries, correct] });
    if (!correct) {
      if (mode === "review") void recordReviewResult(puzzle.id, false);
      set({ status: "wrong", missedTo: to });
      return false;
    }
    const bonus = mode === "daily" && !isDailyPuzzleDone() ? DAILY_PUZZLE_BONUS : 0;
    if (bonus) {
      markDailyPuzzleDone();
      void useProfileStore.getState().addCoins(bonus);
    }
    set({ status: "correct", fen: fenAfterUci(puzzle.fen, uci), last: { from, to }, missedTo: null, bonus });
    return true;
  },

  showHint: () => set({ hinted: true, missedTo: null }),

  next: () => {
    const { queue, index, tries } = get();
    // A skipped puzzle leaves its lamp dark.
    set({ index: index + 1, tries: tries.length > index ? tries : [...tries, false], ...fresh(queue?.[index + 1]) });
  },
}));
