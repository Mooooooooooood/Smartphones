/**
 * Builds src/content/puzzles/easy.json: puzzles for somebody who has just learned how the pieces move, easier than
 * anything in Lichess's file. Few pieces, one clear target, always the same result. Stockfish confirms each one, like
 * the others (see answers.mts). Takes about four minutes.
 *
 *   npx tsx scripts/easyPuzzles.mts
 *
 * The difficulty is a guess from what has to be seen: how far the piece goes, how many others stand around, how many
 * captures there are to choose from. Nobody has measured it on people yet.
 */
import { writeFileSync } from "node:fs";
import type { Chess, PieceSymbol, Square } from "chess.js";
import { HANDMADE, type PuzzleTheme } from "../src/content/puzzles/index.ts";
import { boardOf, WORTH } from "../src/domain/chess/men.ts";
import { uciOf } from "../src/domain/chess/search.ts";
import { legal, play, whyNot, whyRight } from "../src/domain/puzzles/explain.ts";
import { clearlyBest, QUICK } from "./answers.mts";
import { withStockfish } from "./stockfish.mts";

/** How many of each hundred points for climbing, and as puzzles of the day. The weakest stay with the easiest for weeks (test:day30). */
const CLIMB: Record<number, number> = { 1: 560, 2: 400, 3: 240 }, DAILY = 400;
interface Made { fen: string; line: string[]; rating: number; theme: PuzzleTheme }

let state = 20261230;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const one = <T,>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
const SQUARES = Array.from({ length: 64 }, (_, i) => ("abcdefgh"[i % 8] + (8 - (i >> 3))) as Square);
const far = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
type Men = Record<string, string>;
const fenOf = (men: Men) => `${Array.from({ length: 8 }, (_, r) => SQUARES.slice(r * 8, r * 8 + 8).map((s) => men[s] ?? "1").join("").replace(/1+/g, (x) => String(x.length))).join("/")} w - - 0 1`;
/** The same position from Black's side of the board. */
const turned = (men: Men): Men => Object.fromEntries(Object.entries(men).map(([s, m]) => [s[0] + (9 - Number(s[1])), m === m.toUpperCase() ? m.toLowerCase() : m.toUpperCase()]));

/** Both kings behind their pawns, as after castling, or in the middle: what beginners' boards look like. */
function homes(men: Men, pawns: number) {
  const side = (king: string, pawn: string, home: number, front: number) => {
    const place = one(["g", "g", "e", "b"]);
    men[`${place}${home}`] = king;
    const files = one([["f", "g", "h"], ["a", "b", "c"], ["a", "b", "f", "g", "h"], ["a", "b", "g", "h"]]).slice(0, pawns);
    for (const f of files) men[`${f}${front}`] = pawn;
  };
  side("K", "P", 1, 2);
  side("k", "p", 8, 7);
}
const put = (men: Men, man: string, fits: (s: Square) => boolean = () => true) => {
  const free = SQUARES.filter((s) => !men[s] && !(man.toLowerCase() === "p" && /[18]/.test(s)) && fits(s));
  if (!free.length) return undefined;
  const s = one(free);
  men[s] = man;
  return s;
};
const calm = (game: Chess) => {
  const [w, b] = [game.findPiece({ type: "k", color: "w" })[0], game.findPiece({ type: "k", color: "b" })[0]] as Square[];
  return far(w, b) > 1 && !game.attackers(w, "b").length && !game.attackers(b, "w").length;
};
const wins = (fen: string, uci: string) => !whyNot(fen, uci, []);
/** Whoever is ahead anyway wins with many moves, and then no single one is the answer. */
const ahead = (game: Chess) => game.board().flat().reduce((sum, p) => sum + (p && p.type !== "k" ? WORTH[p.type] * (p.color === "w" ? 1 : -1) : 0), 0) > 1;

/** One piece stands there without a guard, and one of yours can take it. `decoys`: others that are guarded. */
function free(decoys: number): Made | null {
  const men: Men = {};
  homes(men, 2 + Math.floor(random() * 3)); // without pawns a piece more often wins nothing
  const man = one([..."NBRQPNBR"]);
  const from = put(men, man, (s) => man !== "P" || Number(s[1]) < 7);
  const prize = one(["n", "b", "r", "q"]);
  const target = put(men, prize);
  for (let i = 0; i < decoys; i++) put(men, one(["n", "b", "p", "r"]));
  if (random() < 0.35) put(men, one(["N", "B", "P"]));
  if (!from || !target) return null;
  const fen = fenOf(men), game = boardOf(fen);
  if (!calm(game) || ahead(game)) return null;
  const takes = legal(game).filter((m) => m.captured);
  const good = takes.filter((m) => !game.attackers(m.to, "b").length && m.captured !== "p");
  if (good.length !== 1 || good[0].to !== target || good[0].promotion || takes.length !== 1 + (decoys && takes.length > 1 ? takes.length - 1 : 0)) return null;
  if (decoys && takes.length < 2) return null; // a decoy nobody could take asks nothing
  const steps = man === "N" ? 2 : far(from, target);
  return { fen, line: [uciOf(good[0])], theme: "hanging-piece", rating: 100 + steps * 9 + (man === "N" ? 22 : man === "P" ? 12 : 0) + Object.keys(men).length * 4 + (takes.length - 1) * 70 };
}

/** Rook or queen on the last row, with the king shut in by his own pawns, or driven to the edge by the other king. */
function mate(): Made | null {
  const men: Men = {};
  const shut = random() < 0.5;
  if (shut) homes(men, 3 + Math.floor(random() * 2));
  else {
    const lone = put(men, "k", (s) => /[ah]/.test(s) || /[18]/.test(s))!;
    put(men, "K", (s) => far(s, lone) === 2);
  }
  const man = one(["R", "Q", "R"]);
  const from = put(men, man);
  if (!shut && random() < 0.4) put(men, one(["R", "P", "B", "N"]));
  if (shut && random() < 0.5) put(men, one(["n", "b"]));
  if (!from) return null;
  const fen = fenOf(men), game = boardOf(fen);
  if (!calm(game)) return null;
  const mates = legal(game).filter((m) => { const next = boardOf(fen); play(next, uciOf(m)); return next.isCheckmate(); });
  if (mates.length !== 1 || mates[0].promotion) return null;
  const back = shut && mates[0].to[1] === "8" && mates[0].piece !== "p";
  return { fen, line: [uciOf(mates[0])], theme: back ? "back-rank" : "mate-in-1", rating: 190 + Object.keys(men).length * 7 + (mates[0].piece === "q" ? 45 : 0) + (back ? 0 : 35) + (mates[0].captured ? 10 : 0) };
}

/** Several pawns, one of them can become a queen that nobody takes. */
function crown(): Made | null {
  const men: Men = {};
  const n = 1 + Math.floor(random() * 2);
  for (const f of [..."abcdefgh"].sort(() => random() - 0.5).slice(0, n)) men[`${f}7`] = "P";
  put(men, "K"); put(men, "k");
  if (n > 1 || random() < 0.5) put(men, one(["r", "b", "n"]));
  if (random() < 0.4) put(men, one(["p", "P"]));
  const fen = fenOf(men), game = boardOf(fen);
  if (!calm(game)) return null;
  const queens = legal(game).filter((m) => m.promotion === "q");
  const good = queens.filter((m) => wins(fen, uciOf(m)));
  if (good.length !== 1 || good[0].captured || queens.length !== n) return null;
  return { fen, line: [uciOf(good[0])], theme: "promotion", rating: 175 + Object.keys(men).length * 8 + (n - 1) * 75 };
}

/** A knight, a queen or a pawn that attacks two at once, and takes the bigger one next. */
function fork(): Made | null {
  const men: Men = {};
  homes(men, 2 + Math.floor(random() * 2));
  const man = one(["N", "N", "N", "Q", "P"]);
  const from = put(men, man, (s) => man !== "P" || Number(s[1]) < 6);
  for (const prize of man === "P" ? ["n", one(["b", "n", "r"])] : [one(["q", "r", "r"]), ...(random() < 0.3 ? [one(["b", "n"])] : [])]) put(men, prize);
  if (!from) return null;
  const fen = fenOf(men), game = boardOf(fen);
  if (!calm(game) || ahead(game)) return null;
  const good = legal(game).filter((m) => m.from === from && !m.captured && !m.promotion).flatMap((m) => {
    const next = boardOf(fen);
    play(next, uciOf(m));
    if (m.piece !== "p" && !next.inCheck()) return [];
    const hit = (["q", "r", "b", "n", "k"] as PieceSymbol[]).flatMap((type) => next.findPiece({ type, color: "b" })).filter((s) => next.attackers(s, "w").includes(m.to));
    return hit.length > 1 && wins(fen, uciOf(m)) ? [{ m, next }] : [];
  });
  if (good.length !== 1) return null;
  const { m, next } = good[0];
  // The answer is a step of the king that protects nothing, or the piece that can save itself.
  const reply = one(legal(next).filter((r) => !r.captured));
  if (!reply) return null;
  const then = boardOf(next.fen());
  play(then, uciOf(reply));
  const gain = legal(then).filter((t) => t.from === m.to && t.captured && t.captured !== "p").sort((a, b) => WORTH[b.captured!] - WORTH[a.captured!])[0];
  if (!gain || gain.promotion) return null;
  return { fen, line: [uciOf(m), uciOf(reply), uciOf(gain)], theme: "fork", rating: 285 + Object.keys(men).length * 7 + (man === "Q" ? 30 : 0) };
}

/** Every kind in turn, until each hundred points has enough candidates. */
const MAKERS: Record<string, () => Made | null> = { free: () => free(0), decoy: () => free(1 + Math.floor(random() * 2)), mate, crown, fork };
/** What a hundred points consist of. Whoever has only seen lesson one knows how pieces take, not yet what a mate looks like. */
const PARTS: Record<number, Record<string, number>> = { 1: { free: 1 }, 2: { free: 0.15, decoy: 0.25, mate: 0.35, crown: 0.25 }, 3: { decoy: 0.3, mate: 0.3, fork: 0.4 } };
/** So many candidates for each one that is kept, because Stockfish turns some down: more than one good move. */
const SPARE: Record<string, number> = { free: 2, decoy: 3.6, mate: 1.1, crown: 4, fork: 3 };
const need = (band: number) => CLIMB[band] + (band > 1 ? DAILY / 2 : 0);
const seen = new Set(HANDMADE.map((p) => p.fen.split(" ")[0]));
const made: Record<string, Made[]> = {};
for (const [band, parts] of Object.entries(PARTS)) for (const [kind, share] of Object.entries(parts)) {
  const list: Made[] = (made[`${band} ${kind}`] = []);
  for (let from = Date.now(); list.length < Math.ceil(need(Number(band)) * share * SPARE[kind]) && Date.now() - from < 90_000; ) {
    const m = MAKERS[kind]();
    if (!m || Math.floor(m.rating / 100) !== Number(band) || !whyRight(m)) continue;
    // Every third one is Black's to move, so that nobody learns only one direction.
    if (list.length % 3 === 2) {
      const men = Object.fromEntries(boardOf(m.fen).board().flat().flatMap((p) => (p ? [[p.square, p.color === "w" ? p.type.toUpperCase() : p.type]] : [])));
      m.fen = fenOf(turned(men)).replace(" w ", " b ");
      m.line = m.line.map((u) => u.replace(/[1-8]/g, (n) => String(9 - Number(n))));
    }
    const place = m.fen.split(" ")[0];
    if (seen.has(place)) continue;
    seen.add(place);
    list.push(m);
  }
  console.log(`${band}00 ${kind}: ${list.length} candidates`);
}

const all = Object.values(made).flat();
const doubts = await withStockfish(all, async (engine, m) => (await clearlyBest(engine, m.fen, m.line, QUICK)) ?? (await clearlyBest(engine, m.fen, m.line, 200_000)));
const sure = new Set(all.filter((_, i) => !doubts[i]));
console.log(`${all.length} looked at by Stockfish, ${sure.size} confirmed`);
const reasons: Record<string, number> = {};
for (const d of doubts) if (d) reasons[d.replace(/:.*/, "")] = (reasons[d.replace(/:.*/, "")] ?? 0) + 1;
console.log(reasons);

const puzzles: Made[] = [], daily: Made[] = [];
for (const [band, parts] of Object.entries(PARTS)) for (const [kind, share] of Object.entries(parts)) {
  const good = made[`${band} ${kind}`].filter((m) => sure.has(m));
  console.log(`${band}00 ${kind}: ${good.length} of ${made[`${band} ${kind}`].length} confirmed`);
  const climb = Math.round(CLIMB[Number(band)] * share), days = Number(band) > 1 ? Math.round((DAILY / 2) * share) : 0;
  if (good.length < climb + days) throw new Error(`Too few ${kind} at ${band}00: ${good.length} of ${climb + days}`);
  puzzles.push(...good.slice(0, climb));
  daily.push(...good.slice(climb, climb + days));
}
daily.sort(() => random() - 0.5); // easy and hard days mixed
puzzles.sort((a, b) => a.rating - b.rating);
let id = 0;
const text = (m: Made) => [`e${String(++id).padStart(3, "0")}`, m.fen.split(" ").slice(0, 4).join(" "), m.line.join(" "), m.rating, m.theme].join(",");
writeFileSync("src/content/puzzles/easy.json", `{\n"daily": ${JSON.stringify(daily.map(text)).replaceAll('","', '",\n"')},\n"puzzles": ${JSON.stringify(puzzles.map(text)).replaceAll('","', '",\n"')}\n}\n`);
console.log(`${puzzles.length} puzzles and ${daily.length} for the days written`);
