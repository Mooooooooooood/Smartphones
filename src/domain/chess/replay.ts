import { Chess, type PieceSymbol } from "chess.js";
import { PIECE_NAMES } from "./men";

/**
 * Pure match-replay reconstruction from a SAN move list (preferred) or a PGN
 * string (fallback for older matches). No engine evaluation — just the moves.
 */

export interface ReplayFrame {
  index: number; // 0 = starting position
  fen: string;
  san?: string;
  color?: "w" | "b";
  from?: string;
  to?: string;
  piece?: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  flags?: string;
}

/** The move that led to a frame, in the engine's notation (e2e4, or b7a8n for a promotion). */
export const frameUci = (frame: ReplayFrame) => `${frame.from}${frame.to}${frame.promotion ?? ""}`;

/** Build the list of board frames (start + one per move), or null if unreplayable. */
export function buildReplay(input: { sans?: string[]; pgn?: string }): ReplayFrame[] | null {
  let sans = input.sans;

  if (!sans || sans.length === 0) {
    if (!input.pgn) return null;
    try {
      const g = new Chess();
      g.loadPgn(input.pgn);
      sans = g.history();
    } catch {
      return null;
    }
  }
  if (!sans || sans.length === 0) return null;

  const g = new Chess();
  const frames: ReplayFrame[] = [{ index: 0, fen: g.fen() }];
  for (let i = 0; i < sans.length; i++) {
    try {
      const mv = g.move(sans[i]);
      frames.push({
        index: i + 1,
        fen: g.fen(),
        san: mv.san,
        color: mv.color,
        from: mv.from,
        to: mv.to,
        piece: mv.piece,
        captured: mv.captured,
        promotion: mv.promotion,
        flags: mv.flags,
      });
    } catch {
      return frames.length > 1 ? frames : null; // stop at the last good move
    }
  }
  return frames;
}

/** What a move did, in one sentence: "Pip's queen takes your knight on c6. Check." */
export function describe(frame: ReplayFrame, mine: boolean, rival: string): string {
  const [whose, theirs] = mine ? ["Your", "a"] : [`${rival}'s`, "your"];
  const what = /[kq]/.test(frame.flags!)
    ? mine ? "You castle" : `${rival} castles`
    : `${whose} ${PIECE_NAMES[frame.piece!]} ${frame.captured ? `takes ${theirs} ${PIECE_NAMES[frame.captured]} on` : "goes to"} ${frame.to}`;
  const end = frame.san!.endsWith("#") ? " Checkmate." : frame.san!.endsWith("+") ? " Check." : "";
  return `${what}${frame.promotion ? ` and becomes a ${PIECE_NAMES[frame.promotion]}` : ""}.${end}`;
}

/** A move that could have been played: "queen takes d5", "knight to f3", "castling". */
export function moveInWords(fen: string, uci: string): string {
  const m = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (/[kq]/.test(m.flags)) return "castling";
  return `${PIECE_NAMES[m.piece]} ${m.captured ? "takes" : "to"} ${m.to}${m.promotion ? `, a new ${PIECE_NAMES[m.promotion]}` : ""}`;
}
