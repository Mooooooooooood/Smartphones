/**
 * One question on a board: what is right, and what to say when an answer isn't. Puzzles, lessons, trials and training
 * all ask this way. Without React, so that the tests can answer thousands of them.
 */
import { boardOf } from "@/domain/chess/men";
import { play, whyNot } from "@/domain/puzzles/explain";

interface Asked {
  /** What to do, in a few words. */
  ask: string;
  fen: string;
  /** The board as Black sees it. */
  black?: boolean;
  /** The opponent's move that led here, in UCI like all moves. */
  last?: string;
  /** Squares lit from the start. */
  show?: string[];
  /** Said on request. The right man or square lights up in any case. */
  hint?: string;
  /** Said once it is solved. */
  why?: string;
}
export type Task = Asked & (
  /** The player's move, the answer to it, the player's move … `also`: other first moves that are as good. `no`: said about a wrong move that breaks no rule and loses nothing. */
  | { kind: "move"; line: string[]; also?: string[]; no?: string }
  /** One of the squares, or all of them. */
  | { kind: "tap"; squares: string[]; all?: boolean; no: string | ((square: string) => string) }
  /** The right answer is the one without a `no`. */
  | { kind: "pick"; choices: { say: string; no?: string }[] }
);

/** How far the player has come. */
export interface Stand {
  fen: string;
  last?: string;
  /** What is left of the line. */
  rest: string[];
  /** Squares found so far. */
  found: string[];
}
export interface Verdict {
  right: boolean;
  done?: boolean;
  /** The board after the answer. */
  stand: Stand;
  /** The board after the opponent has moved, too: how a line goes on, or what is wrong with the move. */
  then?: Stand;
  /** What is wrong, in one or two sentences. */
  why?: string;
}

export const begin = (task: Task): Stand => ({ fen: task.fen, last: task.last, rest: task.kind === "move" ? task.line : [], found: [] });

const after = (stand: Stand, uci: string): Stand => {
  const game = boardOf(stand.fen);
  play(game, uci);
  return { ...stand, fen: game.fen(), last: uci, rest: stand.rest.slice(1) };
};

/** `said`: a legal move, a square, or the number of a choice. */
export function answer(task: Task, stand: Stand, said: string): Verdict {
  if (task.kind === "pick") {
    const { no } = task.choices[Number(said)];
    return { right: !no, done: !no, stand, why: no };
  }
  if (task.kind === "tap") {
    if (!task.squares.includes(said)) return { right: false, stand, why: typeof task.no === "string" ? task.no : task.no(said) };
    if (stand.found.includes(said)) return { right: true, stand };
    const found = [...stand.found, said];
    return { right: true, done: !task.all || found.length === task.squares.length, stand: { ...stand, found } };
  }
  const { rest } = stand;
  const mine = after(stand, said);
  const other = stand.fen === task.fen && task.also?.includes(said);
  if (other || said === rest[0] || boardOf(mine.fen).isCheckmate()) {
    const done = said !== rest[0] || rest.length === 1;
    return { right: true, done, stand: mine, then: done ? undefined : after(mine, rest[1]) };
  }
  const reason = task.no ? (whyNot(stand.fen, said, []) ?? { text: task.no }) : whyNot(stand.fen, said, rest);
  return { right: false, stand: mine, then: reason?.reply ? after(mine, reason.reply) : undefined, why: reason?.text };
}

/** The squares that help: the man to move and where to, or a square to tap. */
export function way(task: Task, stand: Stand): string[] {
  if (task.kind === "pick") return [];
  if (task.kind === "tap") return task.squares.filter((s) => !stand.found.includes(s)).slice(0, 1);
  return [stand.rest[0].slice(0, 2), stand.rest[0].slice(2, 4)];
}
