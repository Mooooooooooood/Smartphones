import { Chess, type Square } from "chess.js";
import { candidatesAt, OPENINGS, type Opening, type OpeningNode } from "@/content/openings";
import { PIECE_NAMES, SIDE_NAMES, WORTH } from "@/domain/chess/men";
import { free, legal, play, whyNot } from "@/domain/puzzles/explain";

/** Why a move isn't the one an opening plays: what it gives away, which other opening it belongs to, or what it does to the rest of the game. Only what is so on the board. */
export function offBook(opening: Opening, path: OpeningNode[], uci: string): string {
  const game = new Chess();
  const before = path.map((n) => game.move(n.san));
  const given = whyNot(game.fen(), uci, []);
  if (given) return given.text;

  const from = uci.slice(0, 2) as Square;
  const me = game.turn();
  const them = me === "w" ? "b" : "w";
  const piece = game.get(from)!.type;
  const name = PIECE_NAMES[piece];
  const hunters = game.attackers(from, them);
  const hunted = piece !== "p" && hunters.length > 0 && (!game.attackers(from, me).length || hunters.some((s) => WORTH[game.get(s)!.type] < WORTH[piece]));
  const book = new Chess(game.fen());
  book.move(candidatesAt(opening, path)[0].san);
  const could = game.getCastlingRights(me);
  const move = play(game, uci);
  const can = game.getCastlingRights(me);

  const other = OPENINGS.find((o) => o !== opening && o.lines.some((line) => line[path.length]?.san === move.san && path.every((n, i) => line[i].san === n.san)));
  if (other) return `That is the ${other.name}. Good too, but another plan.`;
  if (piece === "k" && !move.isKingsideCastle() && !move.isQueensideCastle() && (could.k || could.q)) return "A king that has moved can't castle any more.";
  if (piece === "r" && (could.k !== can.k || could.q !== can.q)) return "With a rook that has moved you can't castle any more.";
  // A pawn that the plan gives up as well is no fault of this move.
  const gift = free(game).find((m) => !free(book).some((b) => b.to === m.to));
  if (gift) return `${SIDE_NAMES[them]}'s ${PIECE_NAMES[gift.piece]} can take your ${PIECE_NAMES[gift.captured!]} on ${gift.to}, and nothing takes back.`;
  if (move.captured && WORTH[move.captured] === WORTH[piece] && legal(game).some((m) => m.captured && m.to === move.to)) return "That is an even trade, and it isn't the plan above.";
  if (hunted) return `That saves the ${name} as well, but it isn't the plan above.`;
  if (!move.captured && before.some((m) => m.color === me && m.to === from)) return `That ${name} has moved before. Bring out a new piece.`;
  if (piece === "p" && /[ah]/.test(move.to)) return "A pawn at the edge does nothing for the centre.";
  if (piece === "q") return "So early in the game the queen is easy to chase.";
  return "You can play that, but it isn't the plan above.";
}
