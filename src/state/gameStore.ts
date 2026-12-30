import { create } from "zustand";
import type { Chess } from "chess.js";
import type { Color, PieceSymbol, Square } from "chess.js";
import { createGame, snapshot, tryMove } from "@/domain/chess/engine";
import { createEngine } from "@/domain/chess/engineClient";
import type { GameSnapshot } from "@/domain/chess/types";
import { loadActiveGame, loadActiveMatch, saveActiveGame, saveActiveMatch } from "@/data/gameRepository";
import { opponentById } from "@/content/opponents";
import type { Reason } from "@/domain/puzzles/explain";
import { resolveSide, type SideChoice } from "@/domain/chess/side";
import { coach } from "@/lib/choices";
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
  /** With hints or moves taken back it raises no rating. */
  helped: boolean;
  /** True until the reward has been computed/persisted. */
  pending: boolean;
}

interface GameState {
  game: Chess;
  snap: GameSnapshot;
  hydrated: boolean;

  /** Engine-suggested move for the side to move (cleared on any board change). */
  hint: { from: Square; to: Square } | null;
  hintThinking: boolean;
  /** The coach holds the rival's answer back: the player's move gives something away. */
  warning: Reason | null;
  /** Hints, and moves taken back, in this match. */
  helped: number;

  mode: PlayMode;
  opponentId: string | null;
  userColor: Color;
  botThinking: boolean;
  result: MatchResultState | null;
  matchStartTime: number | null;
  matchSaved: boolean;

  /** False when it isn't the player's turn or the move isn't legal. */
  move: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  requestHint: () => Promise<void>;
  reset: () => void;
  /** In a match only against rivals with a coach, and the rival's answer goes back as well. */
  undo: () => void;
  /** Let the rival answer in spite of the warning. */
  playOn: () => void;
  /** Brings back a match that was closed before its end. */
  hydrate: () => Promise<void>;

  startMatch: (opponentId: string, side?: SideChoice) => void;
  startPractice: () => Promise<void>;
  exitMatch: () => void;
  resignMatch: () => void;
}

const initialGame = createGame();

/** Thinks for the bot and for hints. Stopped whenever its question no longer matters. */
const engine = createEngine();

export const useGameStore = create<GameState>((set, get) => {
  /** What the coach has said already: a move played again, or a danger the player lives with. */
  let silent = "";

  /** Keeps the position, and in a match all that is needed to go on another day. */
  function remember() {
    const { mode, snap: { pgn }, opponentId, userColor, helped, matchStartTime } = get();
    void (mode === "bot" ? saveActiveMatch({ pgn, opponentId: opponentId!, userColor, helped, startedAt: matchStartTime! }) : saveActiveGame(pgn));
  }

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
        reason = g.isInsufficientMaterial() ? "material" : g.isThreefoldRepetition() ? "repetition" : "fifty";
      } else {
        return; // not actually over
      }
    }

    const moves = s.snap.history.length;
    const helped = s.helped > 0;
    const before = useProfileStore.getState().playRating;
    // Show the recap immediately; fill in the reward once persisted.
    engine.stop();
    set({
      matchSaved: true,
      botThinking: false,
      hint: null,
      hintThinking: false,
      warning: null,
      result: { outcome, reason, moves, helped, xpAwarded: 0, ratingBefore: before, ratingAfter: before, pending: true },
    });

    const opp = opponentById(s.opponentId);
    const reward = await useProfileStore.getState().recordMatch({
      opponentId: s.opponentId ?? "bot",
      opponentName: opp?.name ?? "Bot",
      opponentRating: opp?.rating ?? 400,
      xpReward: opp?.xpReward ?? 10,
      outcome,
      helped,
      reason,
      userColor: s.userColor,
      moves,
      pgn: s.snap.pgn,
      sans: s.snap.history.map((h) => h.san),
      startedAt: s.matchStartTime ?? Date.now(),
      finishedAt: Date.now(),
    });
    if (get().matchStartTime === s.matchStartTime) void saveActiveMatch(null); // only now: its result is stored
    set({
      result: {
        outcome,
        reason,
        moves,
        helped,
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
    set({ snap, botThinking: false, hint: null });
    remember();
    if (game.isGameOver()) void finalizeMatch();
  }

  /** Apply a successful user move's side effects (snapshot, persist, coach, bot reply). */
  async function afterUserMove(fen: string) {
    engine.stop();
    const { game, mode, opponentId } = get();
    const snap = snapshot(game);
    set({ snap, hint: null, hintThinking: false });
    remember();
    if (mode !== "bot") return;
    const { from, to, promotion = "" } = snap.history.at(-1)!;
    const uci = from + to + promotion;
    if (opponentById(opponentId)?.coach && coach.get() !== "off" && uci !== silent && !game.isCheckmate()) {
      set({ botThinking: true });
      const warning = await engine.run("warning", fen, uci);
      if (get().game !== game || !get().botThinking) return; // left or resigned meanwhile
      if (warning && warning.reply !== silent) return set({ botThinking: false, warning });
    }
    void scheduleBot();
  }

  /** Goes on where a match was closed: the rival owes a move, Bea a word, or the end its result. */
  function resume() {
    const { game, userColor } = get();
    const mine = game.turn() !== userColor && game.undo();
    if (!mine) return void scheduleBot();
    const before = game.fen();
    game.move(mine);
    void afterUserMove(before);
  }

  function freshMatchState() {
    const game = createGame();
    return { game, snap: snapshot(game) };
  }

  return {
    game: initialGame,
    snap: snapshot(initialGame),
    hydrated: false,

    hint: null,
    hintThinking: false,
    warning: null,
    helped: 0,

    mode: "idle",
    opponentId: null,
    userColor: "w",
    botThinking: false,
    result: null,
    matchStartTime: null,
    matchSaved: false,

    move: (from, to, promotion) => {
      const fen = get().game.fen();
      if (!isUserTurn() || !tryMove(get().game, from, to, promotion)) return false;
      void afterUserMove(fen);
      return true;
    },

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
        helped: get().helped + 1,
        hint: best ? { from: best.uci.slice(0, 2) as Square, to: best.uci.slice(2, 4) as Square } : null,
      });
      remember();
    },

    reset: () => {
      engine.stop();
      set({ ...freshMatchState(), botThinking: false, hint: null, hintThinking: false });
      remember();
    },

    undo: () => {
      const { game, mode, warning, helped, opponentId, userColor } = get();
      if (mode === "bot") {
        const mine = get().snap.history.some((m) => m.color === userColor);
        if (!opponentById(opponentId)?.coach || !mine || !(warning || isUserTurn())) return;
        if (!warning) game.undo(); // the rival's answer
      }
      const undone = game.undo();
      if (!undone) return;
      engine.stop();
      silent = warning ? undone.lan : "";
      set({ snap: snapshot(game), hint: null, hintThinking: false, warning: null, helped: helped + 1 });
      remember();
    },

    playOn: () => {
      const { warning } = get();
      if (!warning) return;
      silent = warning.reply ?? "";
      set({ warning: null });
      void scheduleBot();
    },

    hydrate: async () => {
      if (get().hydrated) return;
      const match = await loadActiveMatch();
      if (get().hydrated) return;
      if (!match) return set({ hydrated: true });
      const game = createGame(match.pgn);
      set({ hydrated: true, game, snap: snapshot(game), mode: "bot", opponentId: match.opponentId, userColor: match.userColor, helped: match.helped, matchStartTime: match.startedAt });
      resume();
    },

    startMatch: (opponentId, side = "w") => {
      engine.stop();
      silent = "";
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
        warning: null,
        helped: 0,
        matchStartTime: Date.now(),
        matchSaved: false,
      });
      remember();
      // If the user is Black, the bot (White) opens with the first move. Otherwise wake the engine
      // while the player looks at the board, so its start doesn't land on their first move.
      if (userColor === "b") void scheduleBot();
      else void engine.run("hint", get().game.fen(), { maxDepth: 1 });
    },

    startPractice: async () => {
      engine.stop();
      const game = createGame(await loadActiveGame());
      set({ game, snap: snapshot(game), mode: "practice", opponentId: null, botThinking: false, result: null, hint: null, hintThinking: false });
    },

    exitMatch: () => {
      engine.close();
      if (get().mode === "bot") void saveActiveMatch(null);
      set({ mode: "idle", botThinking: false, hint: null, hintThinking: false, warning: null });
    },

    resignMatch: () => {
      void finalizeMatch({ outcome: "loss", reason: "resignation" });
    },
  };
});
