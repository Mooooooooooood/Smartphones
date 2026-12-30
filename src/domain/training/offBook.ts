import { Chess } from "chess.js";
import { OPENINGS, type Opening, type OpeningNode } from "@/content/openings";
import { PIECE_NAMES } from "@/domain/chess/men";
import { play, whyNot } from "@/domain/puzzles/explain";

/** Why a move isn't the one an opening plays: what it gives away, which other opening it belongs to, or what it does to the rest of the game. */
export function offBook(opening: Opening, path: OpeningNode[], uci: string): string {
  const game = new Chess();
  const before = path.map((n) => game.move(n.san));
  const given = whyNot(game.fen(), uci, []);
  if (given) return given.text;
  const could = game.getCastlingRights(game.turn());
  const move = play(game, uci);
  const can = game.getCastlingRights(move.color);
  const other = OPENINGS.find((o) => o !== opening && o.lines.some((line) => line[path.length]?.san === move.san && path.every((n, i) => line[i].san === n.san)));
  if (other) return `That is the ${other.name}. Good too, but another plan.`;
  if (move.piece === "k" && !move.isKingsideCastle() && !move.isQueensideCastle() && (could.k || could.q)) return "A king that has moved can't castle any more.";
  if (move.piece === "r" && (could.k !== can.k || could.q !== can.q)) return "With a rook that has moved you can't castle any more.";
  if (before.some((m) => m.color === move.color && m.to === move.from)) return `That ${PIECE_NAMES[move.piece]} has moved before. Bring out a new piece.`;
  if (move.piece === "p" && /[ah]/.test(move.to)) return "A pawn at the edge does nothing for the centre.";
  if (move.piece === "q") return "So early in the game the queen is easy to chase.";
  return "Nothing is lost, but it isn't the plan above.";
}
