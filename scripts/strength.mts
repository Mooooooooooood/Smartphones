/**
 * Are the rivals as strong as their numbers say? Neighbours play each other, and the stronger ones play Stockfish at strengths that
 * Stockfish itself calls 1320 and more. To run by hand after a change in the engine or the rivals: `npm run strength`, half an hour
 * for 100 games a pair, or `npm run strength -- --only bramble,gallop --games 40`.
 * Every pair of games starts with four random moves that leave the game even, and the second one is played with the colours changed.
 */
import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";
import { Chess } from "chess.js";
import { OPPONENTS } from "@/content/opponents";
import { chooseOpponentMove } from "@/domain/chess/bot";
import { start } from "./stockfish.mts";

const arg = (name: string) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? undefined : process.argv[at + 1]; };
/** Mulberry32: a tiny seeded random generator. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

/** The points of the first of two players, game by game. A player is a rival's id or a strength for Stockfish. */
async function series([first, second]: string[], games: number, seed: number) {
  const rng = dice(seed), judge = start(), open = [judge];
  const [a, b] = [first, second].map((name) => {
    const rival = OPPONENTS.find((o) => o.id === name);
    if (rival) return async (fen: string) => { const m = chooseOpponentMove(fen, rival, rng)!; return m.from + m.to + (m.promotion ?? ""); };
    const engine = start(Number(name));
    open.push(engine);
    return (fen: string) => engine.play(fen, 30_000);
  });
  const ahead = async (g: Chess, nodes: number) => (await judge.ask(g.fen(), { best: 1, nodes }))[0].cp * (g.turn() === "w" ? 1 : -1);
  const points: number[] = [];
  for (let from = ""; points.length < games; ) {
    if (points.length % 2 === 0)
      do {
        const g = new Chess();
        for (let n = 0; n < 4; n++) { const all = g.moves(); g.move(all[Math.floor(rng() * all.length)]); }
        from = Math.abs(await ahead(g, 50_000)) <= 60 ? g.fen() : "";
      } while (!from);
    const g = new Chess(from), [white, black] = points.length % 2 ? [b, a] : [a, b];
    while (!g.isGameOver() && g.history().length < 240) {
      const uci = await (g.turn() === "w" ? white : black)(g.fen());
      g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }
    // What is still open after 120 moves belongs to whoever is clearly ahead.
    const cp = g.isGameOver() ? 0 : await ahead(g, 200_000), won = g.isCheckmate() ? (g.turn() === "w" ? 0 : 1) : cp > 300 ? 1 : cp < -300 ? 0 : 0.5;
    points.push(white === a ? won : 1 - won);
  }
  open.forEach((e) => e.close());
  return points;
}

const pair = arg("pair"), games = Number(arg("games") ?? 100);
if (pair) {
  console.log(JSON.stringify(await series(pair.split(","), games, Number(arg("seed")))));
  process.exit(0);
}

/** Our engine thinks without a pause, so every processor gets a process of its own. */
const PAIRS = [...OPPONENTS.slice(1).map((o, i) => [o.id, OPPONENTS[i].id]), ["sable", "1320"], ["onyx", "1320"], ["onyx", "1600"], ["onyx", "1800"]];
const only = arg("only")?.split(","), chosen = PAIRS.filter(([first]) => !only || only.includes(first));
const PART = 20, jobs = chosen.flatMap((p) => Array.from({ length: Math.ceil(games / PART) }, (_, n) => ({ p: p.join(","), n })));
const played: Record<string, number[]> = {};
await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { stdout } = await promisify(execFile)(process.execPath, [...process.execArgv, process.argv[1], "--pair", job.p, "--games", String(PART), "--seed", String(1000 * PAIRS.findIndex((p) => p.join(",") === job!.p) + job.n)]);
    (played[job.p] ??= []).push(...(JSON.parse(stdout) as number[]));
  }
}));
let off = 0;
for (const p of chosen) {
  const points = played[p.join(",")], n = points.length, mean = points.reduce((x, y) => x + y, 0) / n;
  const spread = Math.sqrt(points.reduce((s, x) => s + (x - mean) ** 2, 0) / n / n), slope = 400 / Math.LN10 / (mean * (1 - mean));
  const measured = 400 * Math.log10(mean / (1 - mean)), error = 2 * spread * slope;
  const [first, second] = p.map((name) => OPPONENTS.find((o) => o.id === name)?.rating ?? Number(name)), says = first - second;
  const fits = Math.abs(measured - says) <= error + 50; // the numbers are rounded to hundreds
  if (!fits) off++;
  console.log(`${fits ? "✓" : "✗"} ${p[0]} – ${p[1]}: ${(100 * mean).toFixed(0)} % of ${n} games, ${measured.toFixed(0)} ± ${error.toFixed(0)} points stronger; the numbers say ${says}`);
}
process.exit(off ? 1 : 0);
