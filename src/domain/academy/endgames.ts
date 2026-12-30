/**
 * Perfect play with king and one man against a lone king. Every position is worked out backwards from the checkmates
 * (with a pawn: from the moments when it becomes a queen that can't be taken), so nothing is downloaded and nothing guessed.
 */
import type { Chess } from "chess.js";
import { boardOf } from "@/domain/chess/men";
import { genMoves, isLegal, makeMove, unmakeMove, uciOf, type SMove } from "@/domain/chess/search";

export type Helper = "q" | "r" | "p";

// a1 = 0, h8 = 63
const near = (a: number, b: number) => Math.abs((a & 7) - (b & 7)) < 2 && Math.abs((a >> 3) - (b >> 3)) < 2;
const step = (from: number, dx: number, dy: number) => {
  const [x, y] = [(from & 7) + dx, (from >> 3) + dy];
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
};
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND = [...STRAIGHT, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const STEPS = Array.from({ length: 64 }, (_, s) => AROUND.map(([x, y]) => step(s, x, y)).filter((t) => t >= 0));

const at = (king: number, lone: number, man: number) => (king << 12) | (lone << 6) | man;
/** The same position with the other side to move. */
const LONE_TO_MOVE = 1 << 18;

/** For every position the half-moves until it is won, plus one. 0: not won. */
export function solve(kind: Helper): Uint8Array {
  const table = new Uint8Array(1 << 19);
  const left = new Uint8Array(1 << 18); // moves of the lone king that don't lose, as far as we know
  const queue = new Int32Array(1 << 19);
  let [head, tail] = [0, 0];
  const set = (i: number, value: number) => { if (!table[i]) { table[i] = value; queue[tail++] = i; } };

  // What the man attacks, past the lone king and up to the other one.
  const hits = new Uint8Array(1 << 18);
  const rays = kind === "r" ? STRAIGHT : AROUND;
  for (let man = 0; man < 64; man++)
    for (let king = 0; king < 64; king++) {
      if (kind === "p") for (const t of [step(man, -1, 1), step(man, 1, 1)]) { if (t >= 0) hits[at(king, t, man)] = 1; }
      else for (const [x, y] of rays) for (let t = step(man, x, y); t >= 0 && t !== king; t = step(t, x, y)) hits[at(king, t, man)] = 1;
    }
  const possible = (king: number, lone: number, man: number) => king !== man && lone !== man && !near(king, lone);

  for (let king = 0; king < 64; king++)
    for (let lone = 0; lone < 64; lone++)
      for (let man = kind === "p" ? 8 : 0; man < (kind === "p" ? 56 : 64); man++) {
        if (!possible(king, lone, man)) continue;
        const i = at(king, lone, man);
        let ways = 0;
        for (const t of STEPS[lone]) if (!near(t, king)) { if (t === man) ways = 99; else if (!hits[at(king, t, man)]) ways++; }
        left[i] = ways;
        if (!ways && hits[i]) set(LONE_TO_MOVE | i, 1);
        const end = man + 8;
        if (kind === "p" && end > 55 && !hits[i] && end !== king && end !== lone && (!near(lone, end) || near(king, end))) set(i, 2);
      }

  while (head < tail) {
    const i = queue[head++];
    const value = table[i] + 1;
    const [king, lone, man] = [(i >> 12) & 63, (i >> 6) & 63, i & 63];
    if (!(i & LONE_TO_MOVE)) {
      for (const from of STEPS[lone]) if (possible(king, from, man) && --left[at(king, from, man)] === 0) set(LONE_TO_MOVE | at(king, from, man), value);
      continue;
    }
    const came = (k: number, m: number) => { if (possible(k, lone, m) && !hits[at(k, lone, m)]) set(at(k, lone, m), value); };
    for (const from of STEPS[king]) came(from, man);
    if (kind === "p") {
      if (man > 15 && man - 8 !== king && man - 8 !== lone) {
        came(king, man - 8);
        if (man >> 3 === 3) came(king, man - 16);
      }
    } else for (const [x, y] of rays) for (let from = step(man, x, y); from >= 0 && from !== king && from !== lone; from = step(from, x, y)) came(king, from);
  }
  return table;
}

const tables: Partial<Record<Helper, Uint8Array>> = {};
/** Tables are made in the engine's own thread and kept here. */
export const learn = (kind: Helper, table: Uint8Array) => { tables[kind] = table; };
export const knows = (kind: Helper) => Boolean(tables[kind]);

/** The table's number for the board, whoever has the king with a man: the strong side is always the one that isn't alone. */
function look(game: Chess): number {
  let [king, lone, man] = [0, 0, 0];
  let kind: Helper = "p";
  const men = game.board().flat().filter((p) => p !== null);
  const strong = men.find((p) => p.type !== "k")?.color;
  if (!strong || men.length !== 3) return 0;
  for (const p of men) {
    const s = (p.square.charCodeAt(0) - 97) + (Number(p.square[1]) - 1) * 8;
    const mine = strong === "w" ? s : s ^ 56; // Black's board turned upside down
    if (p.type !== "k") [man, kind] = [mine, p.type as Helper];
    else if (p.color === strong) king = mine;
    else lone = mine;
  }
  return tables[kind]![at(king, lone, man) | (game.turn() === strong ? 0 : LONE_TO_MOVE)];
}

/** A queen or rook that has just arrived, when a pawn was to be brought home. */
const crowned = (game: Chess, m: SMove) => Boolean(m.promotion) && !game.isStalemate() && !genMoves(game).some((n) => n.captured && isLegal(game, n));

function each(fen: string): { uci: string; value: number }[] {
  const game = boardOf(fen);
  return genMoves(game).flatMap((m) => {
    if (!makeMove(game, m)) return [];
    const value = m.promotion ? (crowned(game, m) ? 1 : 0) : m.captured ? 0 : look(game);
    unmakeMove(game);
    return [{ uci: uciOf(m), value }];
  });
}

/** Moves until checkmate, or until the pawn is a queen, when both sides play their best. 0: it can't be won. */
export const movesToGo = (fen: string) => look(boardOf(fen)) >> 1;
/** The quickest way to win from here. */
export const strongest = (fen: string) => each(fen).filter((m) => m.value).sort((a, b) => a.value - b.value || Number(b.uci.endsWith("q")) - Number(a.uci.endsWith("q")))[0]?.uci;
/** What the lone king does: he saves himself if he can, otherwise he holds out as long as possible. */
export const toughest = (fen: string) => each(fen).sort((a, b) => (a.value || 999) - (b.value || 999)).at(-1)?.uci;
/** How many first moves win. */
export const winners = (fen: string) => each(fen).filter((m) => m.value).map((m) => m.uci);
