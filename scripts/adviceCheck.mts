/**
 * Is the advice of the Game Review good? The rivals play each other, the app reviews every game as it does on a phone, and Stockfish
 * judges each moment at which the review would stop. To run by hand after a change in the engine or the review: `npm run check:advice`,
 * two minutes on four processors. Games and judge are the same every time.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Chess } from "chess.js";
import { OPPONENTS } from "@/content/opponents";
import { analyzeGame, keyMoments, REVIEW, winChance } from "@/domain/chess/analysis";
import { chooseOpponentMove } from "@/domain/chess/bot";
import { dice } from "./dice.mts";
import { withStockfish } from "./stockfish.mts";

interface Moment { game: string; fen: string; played: string; advice: string }
const PAIRS = ["pip,pip", "pip,bramble", "bramble,gallop", "gallop,vex", "vex,sable", "bramble,vex"], GAMES = 8, PARTS = 4;

/** Every moment at which the reviews of one part of the games would stop, for both sides. */
async function moments(part: number) {
  const found: Moment[] = [];
  for (const [i, pair] of PAIRS.entries()) for (let n = part; n < GAMES; n += PARTS) {
    const rng = dice(100 * i + n), who = pair.split(",").map((id) => OPPONENTS.find((o) => o.id === id)!);
    if (n % 2) who.reverse();
    const game = new Chess(), fens: string[] = [], moves: string[] = [];
    while (!game.isGameOver() && moves.length < 80) {
      const { from, to, promotion } = chooseOpponentMove(game.fen(), who[moves.length % 2], rng)!;
      fens.push(game.fen());
      moves.push(from + to + (promotion ?? ""));
      game.move({ from, to, promotion });
    }
    const review = await analyzeGame(moves, REVIEW);
    for (const side of ["w", "b"] as const) for (const ply of keyMoments(review, side)) found.push({ game: `${who.map((o) => o.id).join(" – ")}, move ${(ply >> 1) + 1}`, fen: fens[ply], played: moves[ply], advice: review.perMove[ply].bestUci });
  }
  return found;
}

if (process.argv[2] === "--part") {
  console.log(JSON.stringify(await moments(Number(process.argv[3]))));
  process.exit(0);
}

/** Our engine thinks without a pause, so every part gets a process of its own. */
const parts = await Promise.all(Array.from({ length: PARTS }, async (_, part) => JSON.parse((await promisify(execFile)(process.execPath, [...process.execArgv, process.argv[1], "--part", String(part)])).stdout) as Moment[]));
/** Chance to win in percent. Beyond 15 pawns nothing changes any more. */
const chance = (cp: number) => winChance(Math.max(-1500, Math.min(1500, cp)));
const judged = await withStockfish(parts.flat(), async (engine, m) => {
  const [best] = await engine.ask(m.fen, { best: 1, nodes: 400_000 });
  const of = async (uci: string) => chance(uci === best.uci ? best.cp : (await engine.ask(m.fen, { best: 1, nodes: 400_000, only: [uci] }))[0].cp);
  const advice = await of(m.advice), played = await of(m.played), top = Math.max(chance(best.cp), advice, played);
  return { ...m, best: best.uci, cost: top - played, behind: top - advice, gain: advice - played };
});

let failed = false;
const share = (what: string, holds: (m: (typeof judged)[number]) => boolean, limit: number, atMost = false) => {
  const n = judged.filter(holds).length, percent = (100 * n) / judged.length, ok = atMost ? percent <= limit : percent >= limit;
  failed ||= !ok;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}: ${n} of ${judged.length}, ${percent.toFixed(0)} % (${atMost ? "at most" : "at least"} ${limit} %)`);
};
console.log(`${PAIRS.length * GAMES} games between the rivals. Points are percent of winning chance, as Stockfish sees them.\n`);
share("the marked move cost 5 points or more", (m) => m.cost >= 5, 90);
share("the advice is 5 points or more better than the move played", (m) => m.gain >= 5, 85);
share("the advice is the best move, or at most 10 points behind it", (m) => m.behind <= 10, 90);
share("the advice is worse than the move played", (m) => m.gain <= -5, 3, true);
for (const m of judged.filter((m) => m.gain <= -5)) console.log(`      ${m.game}: ${m.advice} instead of ${m.played}, best was ${m.best}, in ${m.fen}`);
process.exit(failed ? 1 : 0);
