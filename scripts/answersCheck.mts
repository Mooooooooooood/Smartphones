/**
 * Does Stockfish agree with what the app teaches? Every move a lesson or an opening asks for must be as good as the
 * best one, or nearly, and in a puzzle nothing else may come close. Needs Stockfish 16 (see stockfish.mts): it looks at
 * so many positions, not for so long, so the same version always says the same.
 *
 *   npm run check:answers                  everything, about two minutes on four processors
 *   npm run check:answers -- --every 10    every tenth puzzle
 */
import { Chess } from "chess.js";
import { ALL_LESSONS } from "../src/content/academy/index.ts";
import { OPENINGS } from "../src/content/openings.ts";
import { loadPuzzles } from "../src/content/puzzles/index.ts";
import { clearlyBest, QUICK } from "./answers.mts";
import { withStockfish } from "./stockfish.mts";

/** Centipawns a taught move may lie behind the best one. Openings get more room: a sound choice is often 0.5 behind at this depth. */
const LESSON = 60, OPENING = 80;
interface Question { where: string; fen: string; move: string; room: number }
const questions: Question[] = [];

for (const lesson of ALL_LESSONS) for (const step of lesson.steps ?? []) if (step.type === "make-move") for (const move of [step.correctUci].flat()) questions.push({ where: `lesson ${lesson.id}`, fen: step.fen, move, room: LESSON });

for (const { id, side, lines } of OPENINGS) for (const line of lines) {
  const game = new Chess();
  for (const { san } of line) {
    const fen = game.fen(), move = game.move(san);
    if (move.color === side[0]) questions.push({ where: `opening ${id}`, fen, move: move.lan, room: OPENING });
  }
}

const seen = new Map(questions.map((q) => [q.fen + q.move + q.where, q]));
const faults = (await withStockfish([...seen.values()], async (engine, { where, fen, move, room }) => {
  const [best] = await engine.ask(fen, { best: 1, nodes: 400_000 });
  if (best.uci === move) return null;
  const [taught] = await engine.ask(fen, { best: 1, nodes: 400_000, only: [move] });
  // A longer way to mate is still mate, and so is a queen in a won ending.
  const enough = taught.cp >= best.cp - room || taught.cp >= 700;
  return enough ? null : `${where}: ${move} (${taught.cp}) is worse than ${best.uci} (${best.cp}) in ${fen}`;
})).filter(Boolean);

const every = Number(process.argv[process.argv.indexOf("--every") + 1]) || 1;
const { puzzles, daily } = await loadPuzzles();
const asked = [...puzzles, ...daily].filter((_, i) => i % every === 0);
const doubts = (await withStockfish(asked, async (engine, { id, fen, line }) => {
  // Whatever a quick look doubts gets a long one.
  const doubt = (await clearlyBest(engine, fen, line, QUICK)) && (await clearlyBest(engine, fen, line, 400_000));
  return doubt && `puzzle ${id}: ${doubt}`;
})).filter(Boolean);

for (const fault of [...faults, ...doubts]) console.error("✗", fault);
console.log(`\n${seen.size} taught moves looked at, ${faults.length} worse than they should be\n${asked.length} puzzles looked at, ${doubts.length} with a second answer or a better one`);
process.exit(faults.length + doubts.length ? 1 : 0);
