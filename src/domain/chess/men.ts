import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

/** One man on the board, the same one from move to move. */
export interface Man {
  id: number;
  side: Color;
  kind: PieceSymbol;
  at: Square;
  moves: number;
}
export interface Step {
  men: Man[];
  /** Who changed squares: one man, or king and rook. Many after a jump through a game. */
  moved: { was: Man; now: Man }[];
  taken: Man | null;
}

export const PIECE_NAMES: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/** What a man is worth in points, as beginners learn it. */
export const WORTH: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const SIDE_NAMES: Record<Color, string> = { w: "White", b: "Black" };

const read = (fen: string) => {
  const found: { side: Color; kind: PieceSymbol; at: Square }[] = [];
  fen.split(" ")[0].split("/").forEach((row, r) => {
    let c = 0;
    for (const x of row) {
      if (/\d/.test(x)) c += Number(x);
      else found.push({ side: x < "a" ? "w" : "b", kind: x.toLowerCase() as PieceSymbol, at: ("abcdefgh"[c++] + (8 - r)) as Square });
    }
  });
  return found;
};
const distance = (a: Square, b: Square) => Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), Number(a[1]) - Number(b[1]));

export function place(fen: string): Man[] {
  return read(fen).map((p, id) => ({ ...p, id, moves: 0 }));
}

/** The men of the next position. A man that changed squares, or a pawn that became a queen, keeps its id. */
export function follow(before: Man[], fen: string): Step {
  const free = [...before];
  const take = (i: number) => free.splice(i, 1)[0];
  const men: Man[] = [];
  const moved: Step["moved"] = [];
  const arrived = read(fen).filter((p) => {
    const i = free.findIndex((m) => m.at === p.at && m.side === p.side && m.kind === p.kind);
    if (i >= 0) men.push(take(i));
    return i < 0;
  });
  let next = Math.max(-1, ...before.map((m) => m.id)) + 1;
  // Same kind first: only what is left over can be a promotion, or one taken back.
  for (const same of [true, false])
    for (const p of [...arrived]) {
      const [nearest] = free
        .filter((m) => m.side === p.side && (same ? m.kind === p.kind : m.kind === "p" || p.kind === "p"))
        .sort((a, b) => distance(a.at, p.at) - distance(b.at, p.at));
      if (!nearest) continue;
      take(free.indexOf(nearest));
      arrived.splice(arrived.indexOf(p), 1);
      const now = { ...nearest, ...p, moves: nearest.moves + 1 };
      men.push(now);
      moved.push({ was: nearest, now });
    }
  for (const p of arrived) men.push({ ...p, id: next++, moves: 0 });
  return { men: men.sort((a, b) => a.id - b.id), moved, taken: free.length === 1 && moved.length === 1 && free[0].side !== moved[0].now.side ? free[0] : null };
}

/** The board without rules about kings: lessons show positions with few men. */
export const boardOf = (fen: string) => new Chess(fen, { skipValidation: true });

/** What just happened, for players who listen. */
export function say({ moved, taken }: Pick<Step, "moved" | "taken">, fen: string): string {
  const king = moved.find((m) => m.now.kind === "k");
  const castled = moved.length === 2 && king && moved.some((m) => m.now.kind === "r");
  if (moved.length !== 1 && !castled) return "";
  const { was, now } = king ?? moved[0];
  const game = boardOf(fen);
  const what = castled ? "castles" : `${PIECE_NAMES[was.kind]} from ${was.at} to ${now.at}`;
  const end = !game.findPiece({ type: "k", color: game.turn() }).length ? "" : game.isCheckmate() ? " Checkmate." : game.isStalemate() ? " Stalemate." : game.inCheck() ? " Check." : "";
  return `${SIDE_NAMES[now.side]} ${what}${taken ? `, takes a ${PIECE_NAMES[taken.kind]}` : ""}${was.kind !== now.kind ? `, becomes a ${PIECE_NAMES[now.kind]}` : ""}.${end}`;
}
