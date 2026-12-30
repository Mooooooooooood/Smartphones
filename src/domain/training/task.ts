/**
 * One question on a board: what is right, and what to say when an answer isn't. Puzzles, lessons, trials and training
 * all ask this way. Without React, so that the tests can answer thousands of them.
 */
import { movesToGo, strongest, toughest } from "@/domain/academy/endgames";
import { boardOf, PIECE_NAMES } from "@/domain/chess/men";
import { genMoves, isLegal, makeMove, uciOf, type SMove } from "@/domain/chess/search";
import { play, whyNot, type Reason } from "@/domain/puzzles/explain";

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
  | { kind: "move"; line: string[]; also?: string[]; no?: string | ((uci: string) => Reason) }
  /** One of the squares, or all of them. */
  | { kind: "tap"; squares: string[]; all?: boolean; no: string | ((square: string) => string) }
  /** The right answer is the one without a `no`. */
  | { kind: "pick"; choices: { say: string; no?: string }[] }
  /** One man collects stars by the shortest way. The other side stands still. */
  | { kind: "trail"; stars: string[] }
  /** Against a flawless computer, until it is checkmate or the pawn has become a queen. `only`: one move that keeps the win is enough. */
  | { kind: "win"; only?: boolean }
);

/** How far the player has come. */
export interface Stand {
  fen: string;
  last?: string;
  /** What is left of the line, or the shortest way to the stars. */
  rest: string[];
  /** Squares and stars found so far. */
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

export const begin = (task: Task): Stand => ({ fen: task.fen, last: task.last, rest: task.kind === "move" ? task.line : task.kind === "trail" ? shortest(task.fen, task.stars) : [], found: [] });

const stay = (fen: string) => fen.replace(" b ", " w ");
/** The fewest moves that collect every star with White's only man; nothing when it takes more than `most`. */
export function shortest(fen: string, stars: string[], most = 9): string[] {
  const seen = new Set<string>();
  const queue: { fen: string; move?: SMove; stars: string[]; way: string[]; taken: string }[] = [{ fen, stars, way: [], taken: "" }];
  for (const now of queue) {
    if (!now.stars.length) return now.way;
    if (now.way.length === most) continue;
    // A move is made only when its position is looked at: that spares the whole last round.
    const before = boardOf(now.fen);
    if (now.move) makeMove(before, now.move);
    const fen = stay(before.fen());
    const game = boardOf(fen);
    for (const m of genMoves(game)) {
      const stars = now.stars.filter((s) => s !== m.to);
      const taken = m.captured ? now.taken + m.to : now.taken;
      const key = `${m.to} ${stars} ${taken}`;
      if (seen.has(key) || !isLegal(game, m)) continue;
      seen.add(key);
      queue.push({ fen, move: m, stars, way: [...now.way, uciOf(m)], taken });
    }
  }
  return [];
}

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
  if (task.kind === "trail") {
    const to = said.slice(2, 4);
    const found = task.stars.includes(to) && !stand.found.includes(to) ? [...stand.found, to] : stand.found;
    const now = { ...mine, fen: stay(mine.fen), found, rest: shortest(stay(mine.fen), task.stars.filter((s) => !found.includes(s))) };
    if (found.length === task.stars.length || now.rest.length === rest.length - 1) return { right: true, done: found.length === task.stars.length, stand: now };
    return { right: false, stand, why: `From there you need ${now.rest.length} more moves. ${rest.length - 1 === 1 ? "1 is" : `${rest.length - 1} are`} enough.` };
  }
  if (task.kind === "win") {
    const reason = whyNot(stand.fen, said, []);
    if (reason) return { right: false, stand: mine, then: reason.reply ? after(mine, reason.reply) : undefined, why: reason.text };
    if (boardOf(mine.fen).isCheckmate() || said[4]) return { right: true, done: true, stand: mine };
    const reply = toughest(mine.fen)!;
    if (movesToGo(mine.fen)) return { right: true, done: task.only, stand: mine, then: task.only ? undefined : after(mine, reply) };
    return { right: false, stand: mine, then: after(mine, reply), why: `The king goes to ${reply.slice(2, 4)}, and now the pawn doesn't get through any more.` };
  }
  const other = stand.fen === task.fen && task.also?.includes(said);
  if (other || said === rest[0] || boardOf(mine.fen).isCheckmate()) {
    const done = said !== rest[0] || rest.length === 1;
    return { right: true, done, stand: mine, then: done ? undefined : after(mine, rest[1]) };
  }
  const reason = task.no ? (whyNot(stand.fen, said, []) ?? (typeof task.no === "string" ? { text: task.no } : task.no(said))) : whyNot(stand.fen, said, rest);
  return { right: false, stand: mine, then: reason?.reply ? after(mine, reason.reply) : undefined, why: reason?.text };
}

/** The squares that help: the man to move and where to, or a square to tap. */
export function way(task: Task, stand: Stand): string[] {
  if (task.kind === "pick") return [];
  if (task.kind === "tap") return task.squares.filter((s) => !stand.found.includes(s)).slice(0, 1);
  const next = task.kind === "win" ? strongest(stand.fen)! : stand.rest[0];
  return [next.slice(0, 2), next.slice(2, 4)];
}

/** How things stand while a task goes on. */
export function underWay(task: Task, stand: Stand): string {
  const n = stand.rest.length;
  if (task.kind === "trail") {
    const stars = task.stars.length - stand.found.length;
    return `${stars} star${stars > 1 ? "s" : ""} to go. ${n === 1 ? "1 move is" : `${n} moves are`} enough.`;
  }
  if (task.kind !== "win") return "Right so far. What now?";
  const moves = movesToGo(stand.fen);
  const goal = /p/i.test(stand.fen.split(" ")[0]) ? "a queen" : "checkmate";
  return moves > 1 ? `Now it takes ${moves} moves to ${goal} at most.` : goal === "checkmate" ? "One move is checkmate." : "One more step.";
}

const both = (words: string[], word: string) => words.join(", ").replace(/, ([^,]*)$/, ` ${word} $1`);
/** The answer in words, for somebody who had only one try. */
export function rightAnswer(task: Task, stand: Stand): string {
  const man = (square: string) => boardOf(stand.fen).get(square as never);
  if (task.kind === "pick") return `“${task.choices.find((c) => !c.no)!.say}”`;
  if (task.kind === "tap") return both(task.squares.slice(0, task.all ? 8 : 2).map((s) => (man(s) ? `the ${PIECE_NAMES[man(s)!.type]} on ${s}` : s)), task.all ? "and" : "or");
  const [from, to] = way(task, stand);
  return `${PIECE_NAMES[man(from)!.type]} from ${from} to ${to}`;
}
