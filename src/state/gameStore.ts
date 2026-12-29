import { create } from "zustand";
import type { Chess } from "chess.js";
import type { Color, Square } from "chess.js";
import { createGame, legalTargets, snapshot, tryMove } from "@/domain/chess/engine";
import { createEngine } from "@/domain/chess/engineClient";
import type { GameSnapshot } from "@/domain/chess/types";
import { loadActiveGame, saveActiveGame } from "@/data/gameRepository";
import { opponentById } from "@/content/opponents";
import { resolveSide, type SideChoice } from "@/domain/chess/side";
import { useProfileStore } from "@/state/profileStore";

export type PlayMode = "idle" | "practice" | "bot";
export type MatchOutcome = "win" | "loss" | "draw";
export interface MatchResultState {
  outcome: MatchOutcome;
  reason: string;
  moves: number;
  xpAwarded: number;
  ratingBefore: number;
  ratingAfter: number;
  /** True until the reward has been computed/persisted. */
  pending: boolean;
}

interface GameState {
  game: Chess;
  snap: GameSnapshot;
  selected: Square | null;
  targets: Square[];
  notice: string | null;
  userMoveCount: number;
  hydrated: boolean;

  /** Engine-suggested move for the side to move (cleared on any board change). */
  hint: { from: Square; to: Square } | null;
  hintThinking: boolean;

  // Sprint 7 — match mode
  mode: PlayMode;
  opponentId: string | null;
  userColor: Color;
  botThinking: boolean;
  result: MatchResultState | null;
  matchStartTime: number | null;
  matchEndTime: number | null;
  matchSaved: boolean;

  selectSquare: (sq: Square) => void;
  grab: (sq: Square) => void;
  move: (from: Square, to: Square) => boolean;
  clearSelection: () => void;
  clearNotice: () => void;
  requestHint: () => Promise<void>;
  reset: () => void;
  undo: () => void;
  hydrate: () => Promise<void>;

  startMatch: (opponentId: string, side?: SideChoice) => void;
  startPractice: () => void;
  exitMatch: () => void;
  resignMatch: () => void;
}

const initialGame = createGame();

/** Thinks for the bot and for hints. Stopped whenever its question no longer matters. */
const engine = createEngine();

export const useGameStore = create<GameState>((set, get) => {
  function botColor(): Color {
    return get().userColor === "w" ? "b" : "w";
  }

  function isUserTurn(): boolean {
    const s = get();
    if (s.mode !== "bot") return true;
    if (s.result) return false; // match is over — no more input
    return s.game.turn() === s.userColor;
  }

  async function finalizeMatch(forced?: { outcome: MatchOutcome; reason: string }) {
    const s = get();
    if (s.matchSaved || s.mode !== "bot") return;

    let outcome: MatchOutcome;
    let reason: string;
    if (forced) {
      outcome = forced.outcome;
      reason = forced.reason;
    } else {
      const g = s.game;
      if (g.isCheckmate()) {
        const winner: Color = g.turn() === "w" ? "b" : "w";
        outcome = winner === s.userColor ? "win" : "loss";
        reason = "checkmate";
      } else if (g.isStalemate()) {
        outcome = "draw";
        reason = "stalemate";
      } else if (g.isDraw()) {
        outcome = "draw";
        reason = "draw";
      } else {
        return; // not actually over
      }
    }

    const moves = s.snap.history.length;
    const before = useProfileStore.getState().playRating;
    // Show the recap immediately; fill in the reward once persisted.
    engine.stop();
    set({
      matchSaved: true,
      matchEndTime: Date.now(),
      botThinking: false,
      selected: null,
      targets: [],
      hint: null,
      hintThinking: false,
      result: { outcome, reason, moves, xpAwarded: 0, ratingBefore: before, ratingAfter: before, pending: true },
    });

    const opp = opponentById(s.opponentId);
    const reward = await useProfileStore.getState().recordMatch({
      opponentId: s.opponentId ?? "bot",
      opponentName: opp?.name ?? "Bot",
      opponentRating: opp?.rating ?? 400,
      xpReward: opp?.xpReward ?? 10,
      outcome,
      reason,
      userColor: s.userColor,
      moves,
      pgn: s.snap.pgn,
      sans: s.snap.history.map((h) => h.san),
      startedAt: s.matchStartTime ?? Date.now(),
      finishedAt: Date.now(),
    });
    set({
      result: {
        outcome,
        reason,
        moves,
        xpAwarded: reward.xpAwarded,
        ratingBefore: reward.ratingBefore,
        ratingAfter: reward.ratingAfter,
        pending: false,
      },
    });
  }

  async function scheduleBot() {
    const { mode, game, opponentId } = get();
    if (mode !== "bot") return;
    if (game.isGameOver()) {
      void finalizeMatch();
      return;
    }
    if (game.turn() !== botColor()) return;
    set({ botThinking: true });
    const opp = opponentById(opponentId);
    // The bot thinks while it hesitates, so a strong one takes no longer than it must.
    const [mv] = await Promise.all([
      engine.run("move", game.fen(), { depth: opp?.depth ?? 1, skill: opp?.skill ?? 0.1 }),
      new Promise((r) => setTimeout(r, 420 + Math.random() * 380)),
    ]);
    if (get().game !== game || !get().botThinking) return; // left, resigned or restarted meanwhile
    if (!mv) {
      set({ botThinking: false });
      return;
    }
    tryMove(game, mv.from, mv.to, mv.promotion);
    const snap = snapshot(game);
    set({ snap, botThinking: false, selected: null, targets: [], hint: null });
    void saveActiveGame(snap.pgn);
    if (game.isGameOver()) void finalizeMatch();
  }

  /** Apply a successful user move's side effects (snapshot, persist, bot reply). */
  function afterUserMove() {
    engine.stop();
    const g = get().game;
    const snap = snapshot(g);
    set({ snap, selected: null, targets: [], notice: null, hint: null, hintThinking: false, userMoveCount: get().userMoveCount + 1 });
    void saveActiveGame(snap.pgn);
    if (get().mode === "bot") {
      if (g.isGameOver()) void finalizeMatch();
      else void scheduleBot();
    }
  }

  function freshMatchState() {
    const game = createGame();
    return { game, snap: snapshot(game), selected: null, targets: [], notice: null };
  }

  return {
    game: initialGame,
    snap: snapshot(initialGame),
    selected: null,
    targets: [],
    notice: null,
    userMoveCount: 0,
    hydrated: false,

    hint: null,
    hintThinking: false,

    mode: "idle",
    opponentId: null,
    userColor: "w",
    botThinking: false,
    result: null,
    matchStartTime: null,
    matchEndTime: null,
    matchSaved: false,

    selectSquare: (sq) => {
      const { game, selected, targets } = get();
      if (!isUserTurn()) {
        set({ selected: null, targets: [] });
        return;
      }

      if (selected === sq) {
        set({ selected: null, targets: [] });
        return;
      }

      if (selected && targets.includes(sq)) {
        if (tryMove(game, selected, sq)) {
          afterUserMove();
        } else {
          set({ selected: null, targets: [] });
        }
        return;
      }

      const piece = game.get(sq);
      if (piece && piece.color === game.turn()) {
        set({ selected: sq, targets: legalTargets(game, sq) });
      } else {
        set({ selected: null, targets: [] });
      }
    },

    grab: (sq) => {
      const { game } = get();
      if (!isUserTurn()) return;
      const piece = game.get(sq);
      if (piece && piece.color === game.turn()) {
        set({ selected: sq, targets: legalTargets(game, sq) });
      }
    },

    move: (from, to) => {
      const { game } = get();
      if (!isUserTurn()) return false;
      if (tryMove(game, from, to)) {
        afterUserMove();
        return true;
      }
      set({ selected: null, targets: [], notice: "That move isn't legal." });
      return false;
    },

    clearSelection: () => set({ selected: null, targets: [] }),
    clearNotice: () => set({ notice: null }),

    requestHint: async () => {
      const { hint, hintThinking, game } = get();
      if (hint) {
        set({ hint: null }); // tap again to dismiss
        return;
      }
      if (hintThinking || game.isGameOver() || !isUserTurn()) return;
      set({ hintThinking: true });
      const best = await engine.run("hint", game.fen(), { maxDepth: 3, nodeBudget: 120000, timeMs: 700 });
      if (get().game !== game || !get().hintThinking) return; // the board changed meanwhile
      set({
        hintThinking: false,
        hint: best ? { from: best.uci.slice(0, 2) as Square, to: best.uci.slice(2, 4) as Square } : null,
      });
    },

    reset: () => {
      engine.stop();
      const game = createGame();
      const snap = snapshot(game);
      set({ game, snap, selected: null, targets: [], botThinking: false, hint: null, hintThinking: false });
      void saveActiveGame(snap.pgn);
    },

    undo: () => {
      const { game, mode } = get();
      if (mode === "bot") return; // matches aren't take-backs
      const undone = game.undo();
      if (!undone) return;
      engine.stop();
      const snap = snapshot(game);
      set({ snap, selected: null, targets: [], hint: null, hintThinking: false });
      void saveActiveGame(snap.pgn);
    },

    hydrate: async () => {
      if (get().hydrated) return;
      const pgn = await loadActiveGame();
      if (pgn) {
        const game = createGame(pgn);
        set({ game, snap: snapshot(game), hydrated: true });
      } else {
        set({ hydrated: true });
      }
    },

    startMatch: (opponentId, side = "w") => {
      engine.stop();
      const userColor = resolveSide(side);
      set({
        ...freshMatchState(),
        mode: "bot",
        opponentId,
        userColor,
        botThinking: false,
        result: null,
        hint: null,
        hintThinking: false,
        matchStartTime: Date.now(),
        matchEndTime: null,
        matchSaved: false,
      });
      void saveActiveGame(get().snap.pgn);
      // If the user is Black, the bot (White) opens with the first move. Otherwise wake the engine
      // while the player looks at the board, so its start doesn't land on their first move.
      if (userColor === "b") void scheduleBot();
      else void engine.run("hint", get().game.fen(), { maxDepth: 1 });
    },

    startPractice: () => {
      engine.stop();
      set({ mode: "practice", opponentId: null, botThinking: false, result: null, hint: null, hintThinking: false });
    },

    exitMatch: () => {
      engine.close();
      set({ mode: "idle", botThinking: false, hint: null, hintThinking: false });
    },

    resignMatch: () => {
      void finalizeMatch({ outcome: "loss", reason: "resignation" });
    },
  };
});
