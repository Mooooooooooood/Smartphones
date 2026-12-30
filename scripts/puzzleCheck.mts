/**
 * Every puzzle of the app: legal, possible, and it does what its theme says. The calendar of the puzzle of the day.
 * Whether an answer is the best one is Stockfish's business: `npm run check:answers`. Run: npm run test:puzzles
 */
import { Chess } from "chess.js";
import { loadPuzzles, PUZZLE_THEMES, type Puzzle } from "../src/content/puzzles/index.ts";
import { expectedScore } from "../src/domain/progression/rating.ts";
import { dailyPuzzle } from "../src/domain/training/dailyPuzzle.ts";

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, got?: unknown) => {
  if (cond) pass++;
  else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got).slice(0, 400)})`); }
};

const book = await loadPuzzles(), { puzzles, daily, easyDaily, find } = book;
const all = [...puzzles, ...daily, ...easyDaily];

/** What is wrong with a puzzle, or nothing. */
function fault({ fen, line, last, theme, rating }: Puzzle): string | undefined {
  const game = new Chess(fen); // throws on an impossible board
  const [board, side, , ep] = fen.split(" ");
  const other = new Chess(`${board} ${side === "w" ? "b" : "w"} - - 0 1`, { skipValidation: true });
  if (other.inCheck()) return "the king of the side that just moved could be taken";
  if (/P{9}/.test(board.replace(/[^P]/g, "")) || /p{9}/.test(board.replace(/[^p]/g, ""))) return "nine pawns";
  if (last) {
    const [from, to] = [last.slice(0, 2), last.slice(2, 4)] as ["a1", "a1"];
    if (game.get(from) || game.get(to)?.color === side || !game.get(to)) return `the move before, ${last}, doesn't lead here`;
  }
  if (ep !== "-" && !last) return "taking in passing without the move before";
  if (line.length % 2 === 0) return "the opponent has the last word";
  if (rating < 100 || rating >= 2000) return `rating ${rating}`;
  const moves = line.map((uci) => game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })); // throws on an illegal move
  const mate = game.isCheckmate();
  if (theme === "mate-in-1" && !(mate && line.length === 1)) return "no mate in one";
  if (theme === "mate-in-2" && !(mate && line.length === 3)) return "no mate in two";
  if (/back-rank|checkmate-pattern/.test(theme) && !mate) return "no mate";
  if (theme === "promotion" && !mate && !moves.some((m, i) => i % 2 === 0 && m.promotion)) return "no new queen";
  if (mate !== /mate|back-rank/.test(theme) && !/promotion/.test(theme) && !mate) return "a mate by name only";
}
const faults = all.flatMap((p) => { try { const f = fault(p); return f ? [`${p.id}: ${f}`] : []; } catch (e) { return [`${p.id}: ${String(e)}`]; } });
for (const f of faults.slice(0, 20)) console.error("✗", f);
ok("every puzzle is legal to its end, possible, and does what its theme says", !faults.length, `${faults.length} faults`);
ok("no id looks like a number: the order of the tries is the order of the keys", all.every((p) => !/^[1-9]\d*$/.test(p.id)));
ok("every id is there once and finds its puzzle", new Set(all.map((p) => p.id)).size === all.length && all.every((p) => find(p.id) === p));
ok("no position is asked twice", new Set(all.map((p) => p.fen.split(" ").slice(0, 2).join(" "))).size === all.length, all.length - new Set(all.map((p) => p.fen.split(" ").slice(0, 2).join(" "))).size);

const count = (test: (p: Puzzle) => boolean) => puzzles.filter(test).length;
ok("5,000 puzzles or more", puzzles.length >= 5000, puzzles.length);
// Below 400 they are for a few weeks at the very beginning, on boards with few pieces.
for (let from = 100; from < 2000; from += 100) ok(`${from} to ${from + 100}: ${from < 400 ? 150 : 250} puzzles or more`, count((p) => p.rating >= from && p.rating < from + 100) >= (from < 400 ? 150 : 250), count((p) => p.rating >= from && p.rating < from + 100));
const pieces = (p: Puzzle) => p.fen.split(" ")[0].replace(/[\d/]/g, "").length;
ok("a first puzzle: at least half of the pieces are gone, and one move solves it", puzzles.filter((p) => p.rating < 200).every((p) => pieces(p) <= 16 && p.line.length === 1), Math.max(...puzzles.filter((p) => p.rating < 200).map(pieces)));
for (const t of PUZZLE_THEMES) ok(`${t}: 100 puzzles or more`, count((p) => p.theme === t) >= 100, count((p) => p.theme === t));

// ---- The puzzle of the day ----
const days = Array.from({ length: 1200 }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));
for (const [who, rating] of [["beginners", 400], ["everybody else", 600]] as const) {
  const ids = days.map((d) => dailyPuzzle(book, rating, d).id);
  ok(`${who}: any 365 days in a row have 365 different puzzles`, ids.every((_, i) => i + 365 > ids.length || new Set(ids.slice(i, i + 365)).size === 365));
}
ok("none of them is among the others", [...daily, ...easyDaily].every((p) => !puzzles.includes(p)));
const span = (list: Puzzle[]) => [Math.min(...list.map((p) => p.rating)), Math.max(...list.map((p) => p.rating))];
ok("they suit most players", span(daily)[0] >= 500 && span(daily)[1] < 900, span(daily));
ok("and a beginner has a chance", span(easyDaily)[0] >= 100 && span(easyDaily)[1] < 400 && days.every((d) => dailyPuzzle(book, 719, d).rating < 400 && dailyPuzzle(book, 720, d).rating >= 500), span(easyDaily));
const odds = (rating: number) => days.reduce((sum, d) => sum + expectedScore(rating, dailyPuzzle(book, rating, d).rating), 0) / days.length;
ok("whoever gets the puzzle of the day solves it more often than not", [400, 500, 600, 719, 720, 800, 1000].every((r) => odds(r) >= 0.5), [400, 500, 600, 719, 720, 800, 1000].map(odds));

console.log(`${puzzles.length} puzzles and ${daily.length} + ${easyDaily.length} for the days\n\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All puzzles are sound");
