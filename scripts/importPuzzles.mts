/**
 * Builds src/content/puzzles/lichess.json from Lichess's open puzzle file (CC0, https://database.lichess.org/#puzzles).
 * Takes about 20 minutes, most of it for Stockfish. Needs `zstd` and Stockfish (see stockfish.mts).
 *
 *   npx tsx scripts/importPuzzles.mts <lichess_db_puzzle.csv.zst>
 *
 * One puzzle is one line of text: id, position with the player to move, the moves (player, answer, player …), rating,
 * theme, the opponent's move that led here.
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";
import { play, whyRight } from "../src/domain/puzzles/explain.ts";
import { withStockfish } from "./stockfish.mts";
import { clearlyBest, QUICK } from "./answers.mts";

const DAILY = 400;
/** For each hundred points. Beginners stay below 800 for months, so there are twice as many for them (test:day30). */
const perBand = (band: number) => (band < 8 ? 700 : 340);
/** Stockfish 17 sees a second answer or a better one here, version 16 doesn't: an answer shouldn't be a matter of opinion. */
const DOUBTED = "r2sGa AXqIZ J0hxX WCdJK 22gns 55zwa DLLsr eEKk9 jGn9t 8N85Y HcWwm JXZOR 0jMUi UhEpP".split(" ");
const SPARE = 1.35; // candidates per place, because Stockfish turns some down

interface Candidate { id: string; fen: string; line: string[]; rating: number; theme: string; last: string }

/** Mates with a name of their own. The back rank has a theme for itself. */
const PATTERN = /smotheredMate|hookMate|arabianMate|anastasiaMate|doubleBishopMate|bodenMate|dovetailMate|swallowstailMate|epauletteMate|operaMate|morphysMate|cornerMate|killBoxMate|triangleMate|vukovicMate|blindSwineMate|pillsburysMate|balestraMate/;
function themeOf(tags: string): string | null {
  const has = (tag: string) => tags.split(" ").includes(tag);
  if (/castling|enPassant|underPromotion/.test(tags)) return null;
  if (/mateIn/.test(tags)) return has("backRankMate") ? "back-rank" : PATTERN.test(tags) ? "checkmate-pattern" : has("mateIn1") ? "mate-in-1" : has("mateIn2") ? "mate-in-2" : null;
  if (/discoveredAttack|discoveredCheck|doubleCheck/.test(tags)) return "discovered-attack";
  if (has("skewer")) return "skewer";
  if (has("pin")) return "pin";
  if (/capturingDefender|deflection/.test(tags)) return "remove-defender";
  if (has("promotion")) return "promotion";
  if (has("fork")) return "fork";
  return has("hangingPiece") ? "hanging-piece" : null;
}

/** The same mixed order on every run. */
const shuffle = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Legal to the end, no special moves by the player, and the app can say why it works: checkmate, a new queen or two points won. */
function pays(c: Candidate): boolean {
  const game = new Chess(c.fen);
  return c.line.map((uci) => play(game, uci)).every((move, i) => i % 2 === 1 || !(move.isEnPassant() || move.isKingsideCastle() || move.isQueensideCastle() || (move.promotion && move.promotion !== "q"))) && whyRight(c) !== "";
}

const file = process.argv[2];
if (!file) throw new Error("Which file? npx tsx scripts/importPuzzles.mts <lichess_db_puzzle.csv.zst>");
const bands: Record<number, Candidate[]> = {};
let rows = 0;
for await (const row of createInterface({ input: spawn("zstd", ["-dc", file], { stdio: ["ignore", "pipe", "inherit"] }).stdout })) {
  const [id, before, moves, rating, deviation, popularity, plays, tags] = row.split(",");
  rows++;
  const easy = Number(rating) < 600; // there are few of those
  if (!(Number(rating) >= 400 && Number(rating) < 2000) || Number(deviation) > (easy ? 100 : 90) || Number(popularity) < (easy ? 85 : 90) || Number(plays) < (easy ? 500 : 1000)) continue;
  const theme = themeOf(tags);
  const [last, ...line] = moves.split(" ");
  if (!theme || line.length > 7 || DOUBTED.includes(id)) continue;
  (bands[Math.floor(Number(rating) / 100)] ??= []).push({ id, fen: before, line, rating: Number(rating), theme, last });
}
console.log(`${rows.toLocaleString("en")} puzzles read; pass the filter: ${Object.entries(bands).map(([b, all]) => `${b}00: ${all.length}`).join(", ")}`);

/** The themes take turns, so that no band is all forks. */
function mixed(all: Candidate[]): Candidate[] {
  const byTheme: Record<string, Candidate[]> = {};
  for (const c of all.sort((a, b) => shuffle(a.id) - shuffle(b.id))) (byTheme[c.theme] ??= []).push(c);
  const lists = Object.keys(byTheme).sort().map((t) => byTheme[t]);
  return Array.from({ length: Math.max(...lists.map((l) => l.length)) }, (_, i) => lists.map((l) => l[i]).filter(Boolean)).flat();
}
const wanted = (band: number) => perBand(band) + (band >= 5 && band <= 8 ? DAILY / 4 : 0);
const picked = Object.keys(bands).map(Number).flatMap((band) => mixed(bands[band]).slice(0, Math.ceil(wanted(band) * SPARE)));
for (const c of picked) {
  const game = new Chess(c.fen);
  game.move({ from: c.last.slice(0, 2), to: c.last.slice(2, 4), promotion: c.last[4] });
  c.fen = game.fen();
}
const paying = picked.filter(pays);
console.log(`${picked.length} picked, ${paying.length} win something`);

const started = performance.now();
let asked = 0;
const verdicts = await withStockfish(paying, async (engine, c) => {
  // The quick look is the one that every pull request repeats, so a puzzle has to pass that too.
  const doubt = (await clearlyBest(engine, c.fen, c.line, QUICK)) ?? (await clearlyBest(engine, c.fen, c.line, 200_000));
  if (++asked % 500 === 0) console.log(`${asked} asked, ${Math.round((performance.now() - started) / 1000)} s`);
  return doubt;
});
const sure = paying.filter((_, i) => !verdicts[i]);
const why: Record<string, number> = {};
for (const v of verdicts) if (v) why[v.replace(/:.*/, "")] = (why[v.replace(/:.*/, "")] ?? 0) + 1;
console.log(`${sure.length} confirmed; turned down: ${JSON.stringify(why)}`);

const daily: Candidate[] = [], puzzles: Candidate[] = [];
for (const band of Object.keys(bands).map(Number)) {
  const all = sure.filter((c) => Math.floor(c.rating / 100) === band);
  const days = band >= 5 && band <= 8 ? all.filter((_, i) => i % 5 === 4).slice(0, DAILY / 4) : [];
  daily.push(...days);
  puzzles.push(...all.filter((c) => !days.includes(c)).slice(0, perBand(band)));
}
daily.sort((a, b) => shuffle(`day ${a.id}`) - shuffle(`day ${b.id}`)); // easy and hard days mixed
puzzles.sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1));
const text = (c: Candidate) => [c.id, c.fen.split(" ").slice(0, 4).join(" "), c.line.join(" "), c.rating, c.theme, c.last].join(",");
writeFileSync("src/content/puzzles/lichess.json", `{\n"daily": ${JSON.stringify(daily.map(text), null, 0).replaceAll('","', '",\n"')},\n"puzzles": ${JSON.stringify(puzzles.map(text), null, 0).replaceAll('","', '",\n"')}\n}\n`);
console.log(`${puzzles.length} puzzles and ${daily.length} for the days written`);
