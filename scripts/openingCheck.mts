/**
 * Opening trainer checks (Sprint 26, branching in Sprint 29): every variation in
 * every repertoire tree is legal, the learner plays the right colour, the
 * learner's book moves are not engine blunders, and each learner move carries a
 * teaching note. The opponent may branch; the learner may not (one book move per
 * decision). Run: npm run test:openings
 */
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import {
  OPENINGS,
  openingById,
  moverAt,
  isLearnerTurn,
  enumeratePaths,
  variationCount,
  type OpeningNode,
} from "../src/content/openings.ts";
import { searchEval } from "../src/domain/chess/search.ts";
import { PIECE_NAMES, WORTH } from "../src/domain/chess/men.ts";
import { offBook } from "../src/domain/training/offBook.ts";
import { falseClaim } from "./claims.mts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean) {
  if (cond) pass++;
  else { fail++; console.error("✗", name); }
}

ok("mover alternates from White", moverAt(0) === "white" && moverAt(1) === "black" && moverAt(2) === "white");
ok("opening ids are unique", new Set(OPENINGS.map((o) => o.id)).size === OPENINGS.length);
ok("openById resolves and misses correctly", openingById("italian")?.name === "Italian Game" && openingById("nope") === undefined);
ok("there are both White and Black repertoires", OPENINGS.some((o) => o.side === "white") && OPENINGS.some((o) => o.side === "black"));
ok("at least one opening branches (an opponent variation)", OPENINGS.some((o) => variationCount(o) >= 2));

// The learner gets exactly one book move per decision; only the opponent branches.
function checkLearnerSingletons(o: (typeof OPENINGS)[number], nodes: OpeningNode[], ply: number): boolean {
  if (nodes.length === 0) return true;
  if (isLearnerTurn(o, ply) && nodes.length !== 1) return false;
  return nodes.every((n) => checkLearnerSingletons(o, n.replies, ply + 1));
}

for (const o of OPENINGS) {
  ok(`${o.id}: learner branches are single book moves`, checkLearnerSingletons(o, o.tree, 0));
  ok(`${o.id}: learner's first move belongs to their colour`, isLearnerTurn(o, o.side === "white" ? 0 : 1));

  const paths = enumeratePaths(o.tree);
  let allLegal = true;
  let everyLearnerHasNote = true;
  let minLearnerMoves = Infinity;
  let worstLearnerEval = 9999;

  for (const path of paths) {
    const g = new Chess();
    let learnerMoves = 0;
    for (let ply = 0; ply < path.length; ply++) {
      if (isLearnerTurn(o, ply)) {
        learnerMoves++;
        if (!path[ply].note || path[ply].note!.length === 0) everyLearnerHasNote = false;
        worstLearnerEval = Math.min(worstLearnerEval, searchEval(g.fen(), 2)); // mover-positive
      }
      const m = g.move(path[ply].san);
      if (!m) { allLegal = false; break; }
    }
    minLearnerMoves = Math.min(minLearnerMoves, learnerMoves);
  }

  ok(`${o.id}: every variation is legal`, allLegal);
  ok(`${o.id}: each variation has a few teaching moves`, minLearnerMoves >= 4);
  ok(`${o.id}: every learner move has a teaching note`, everyLearnerHasNote);
  ok(`${o.id}: learner's moves are sound (no blunders)`, worstLearnerEval >= -150);
}

// ---- What the notes say is so on the board ----

const kind = (word: string) => (Object.keys(PIECE_NAMES) as PieceSymbol[]).find((k) => PIECE_NAMES[k] === word);
interface Seen { was: Chess; now: Chess; m: Move; me: Color; them: Color }
const hits = (g: Chess, from: string, to: string, by: Color) => g.attackers(to as Square, by).includes(from as Square);
/** Squares that the man on `at` reaches now and didn't before. */
const freed = ({ was, now, me }: Seen, at: Square) => now.board().flatMap((r, y) => r.map((_, x) => ("abcdefgh"[x] + (8 - y)) as Square)).some((s) => hits(now, at, s, me) && !hits(was, at, s, me));
const own = ({ now, me }: Seen, type: PieceSymbol) => now.board().flat().filter((p) => p?.color === me && p.type === type).map((p) => p!.square);
/** Every note has to match one of these, and what it says has to be true. */
const CLAIMS: [RegExp, (seen: Seen, ...words: string[]) => boolean][] = [
  [/^A pawn in the centre\. Your bishop and your queen can come out\.$/, (s) => /[de][45]/.test(s.m.to) && own(s, "b").some((b) => freed(s, b)) && freed(s, own(s, "q")[0])],
  [/^A pawn in the centre, and the bishop on (\w\d) can come out\.$/, (s, at) => /[de][45]/.test(s.m.to) && s.now.get(at as Square)?.type === "b" && freed(s, at as Square)],
  [/attacks? the (\w+) on (\w\d)/i, ({ now, m, me, them }, what, at) => now.get(at as Square)?.type === kind(what) && now.get(at as Square)?.color === them && now.attackers(at as Square, me).length > 0 && (hits(now, m.to, at, me) || now.attackers(at as Square, me).some((a) => now.get(a)?.type === "b"))],
  [/attacks the knight that protects (\w\d)/, ({ now, m, me, them }, at) => now.board().flat().some((p) => p?.color === them && p.type === "n" && hits(now, m.to, p.square, me) && hits(now, p.square, at, them))],
  [/^Attack (\w\d)\. If White takes, your c-pawn takes back/, ({ now, m, me }, at) => hits(now, m.to, at, me) && now.attackers(m.to, me).some((a) => a[0] === "c" && now.get(a)?.type === "p")],
  [/(?:looks at|looking at) (\w\d)/, ({ now, m, me }, at) => hits(now, m.to, at, me)],
  [/Only the king protects that pawn/, ({ now, them }) => now.attackers("f7", them).length === 1 && now.get("f7")?.type === "p" && now.get(now.attackers("f7", them)[0])?.type === "k"],
  [/keeps Black's pieces out of (\w\d)/, ({ now, m, me, them }, at) => hits(now, m.to, at, me) && now.attackers(at as Square, them).length > 0 && !now.get(at as Square)],
  [/^(?:Black attacks (\w\d)|The knight attacks (\w\d) as well)\. (?:This|One more) pawn protects it/, ({ now, m, me, them }, a, b) => m.piece === "p" && now.attackers((a ?? b) as Square, them).length >= (a ? 1 : 2) && hits(now, m.to, a ?? b, me)],
  [/(?:protects|will protect the next one, on) (\w\d)(?:\.|,| and)/, ({ now, m, me }, at) => hits(now, m.to, at, me) || now.attackers(at as Square, me).length > 0],
  [/lets the other bishop out/, (s) => own(s, "b").some((b) => freed(s, b))],
  [/^Your king goes to safety, and the rook joins the game\.$/, ({ m }) => m.isKingsideCastle()],
  [/A pawn on (\w\d) would shut it in|before a pawn on (\w\d) shuts it in/, ({ now, m, me }, a, b) => m.piece === "b" && hits(now, m.to, a ?? b, me)],
  [/Black wants to trade\. Here the h-pawn takes back and frees your rook/, ({ now }) => { const g = new Chess(now.fen()); g.move("a6"); g.move("a3"); g.move("Bxg3"); return Boolean(g.move("hxg3")) && g.attackers("h7", "w").includes("h1"); }],
  [/right beside Black's king/, ({ now, m, me }) => hits(now, m.to, "h7", me) && now.get("g8")?.type === "k"],
  [/^The queen takes back/, ({ m }) => m.piece === "q" && Boolean(m.captured)],
  [/^(?:The (knight)|A (pawn)) attacks your (\w+)\./, ({ was, m, them }, a, b, mine) => m.piece === kind(mine) && was.attackers(m.from, them).some((x) => was.get(x)?.type === kind(a ?? b))],
  [/^Attacked again/, ({ was, m, them }) => was.attackers(m.from, them).length > 0],
  [/On (\w\d) nothing reaches her/, ({ now, m, them }, at) => m.to === at && !now.attackers(m.to, them).length],
  [/On (\w\d) two pawns protect it/, ({ now, m, me }, at) => m.to === at && now.attackers(m.to, me).filter((a) => now.get(a)?.type === "p").length === 2],
  [/^The knight comes out, towards the centre\.$/, ({ m }) => m.piece === "n" && /[cf]/.test(m.to)],
  [/opens a way home for the queen/, (s) => freed(s, own(s, "q")[0])],
  [/^Take the pawn\. The knight takes back, and you can attack it/, ({ now, m, them }) => m.captured === "p" && now.attackers(m.to, them).some((a) => now.get(a)?.type === "n") && now.moves().includes("Nxe4")],
  [/^The rook comes to the middle/, ({ m }) => m.piece === "r" && /[de]/.test(m.to)],
  [/^Offer this pawn\. If Black takes it, the centre is yours/, ({ now, m }) => now.moves({ verbose: true }).some((x) => x.captured && x.to === m.to)],
  [/attacks (\w\d) a second time/, ({ now, m, me }, at) => hits(now, m.to, at, me) && now.attackers(at as Square, me).length === 2],
  [/^If the knight on (\w\d) moves, your bishop can take the queen behind it\.$/, ({ now, m, me, them }, at) => { const g = new Chess(now.fen()); return g.remove(at as Square)?.type === "n" && g.board().flat().some((p) => p?.color === them && p.type === "q" && hits(g, m.to, p.square, me)); }],
  [/One more piece, and you can castle/, ({ now }) => ["f1", "g1"].filter((s) => now.get(s as Square)).length === 1],
  [/now you can castle/, ({ now, me }) => new Chess(now.fen().replace(/ [wb] /, ` ${me} `)).moves().includes("O-O")],
  [/^You have the pawn back, and your bishop is out/, ({ m }) => m.piece === "b" && m.captured === "p"],
];
/** What the side to move can take for nothing: nobody takes back. */
const free = (c: Chess) => c.moves({ verbose: true }).filter((m) => m.captured && !new Chess(m.after).moves({ verbose: true }).some((n) => n.captured && n.to === m.to));
/** Attacked by something smaller, or attacked and without protection. */
const inDanger = (c: Chess, square: Square, me: Color) => { const by = c.attackers(square, me === "w" ? "b" : "w"); return by.length > 0 && (!c.attackers(square, me).length || by.some((a) => WORTH[c.get(a)!.type] < WORTH[c.get(square)!.type])); };
let notes = 0;
let slips = 0;
const kinds = new Set<string>();
const walk = (o: (typeof OPENINGS)[number], path: OpeningNode[], next: OpeningNode[]) => {
  const g = new Chess();
  for (const n of path) g.move(n.san);
  for (const node of next) {
    if (isLearnerTurn(o, path.length)) {
      const now = new Chess(g.fen());
      const m = now.move(node.san);
      const seen: Seen = { was: new Chess(g.fen()), now, m, me: m.color, them: m.color === "w" ? "b" : "w" };
      const said = CLAIMS.flatMap(([words, holds]) => { const found = node.note!.match(words); return found ? [holds(seen, ...found.slice(1))] : []; });
      notes++;
      ok(`${o.id} ${node.san}: "${node.note}" is true`, said.length > 0 && said.every(Boolean));
      ok(`${o.id} ${node.san}: short enough`, node.note!.length <= 75 && !/[\u2013\u2014]/.test(node.note!));
      // Every other move here gets its reason.
      const all = g.moves({ verbose: true });
      const givenAnyway = free(now).map((f) => f.to);
      // Knights and bishops that still stand at home and can come out without losing anything.
      const fresh = all.some((f) => /[nb]/.test(f.piece) && new Chess().get(f.from)?.type === f.piece && new Chess().get(f.from)?.color === f.color && falseClaim(g.fen(), f.lan, []) === "no reason");
      for (const x of all) {
        if (x.san === node.san) continue;
        slips++;
        const why = offBook(o, path, x.lan);
        const home = new Chess().get(x.from);
        const after = new Chess(x.after);
        const rights = (c: Chess) => { const r = c.getCastlingRights(x.color); return Number(r.k) + Number(r.q); };
        const other = why.match(/^That is the (.+)\. Good too/)?.[1];
        const gift = why.match(/^\w+'s (\w+) can take your (\w+) on (\w\d), and nothing takes back\.$/);
        const gifts = free(after).filter((f) => !givenAnyway.includes(f.to));
        const chased = x.piece !== "p" && inDanger(g, x.from, x.color);
        const fault = why.length > 90 || why.length < 20 ? "length"
          : other ? !OPENINGS.some((p) => p.name === other && enumeratePaths(p.tree).some((l) => [...path.map((n) => n.san), x.san].every((san, i) => l[i]?.san === san)))
          : /^A king that has moved/.test(why) ? x.piece !== "k" || !rights(g) || rights(after) > 0
          : /^With a rook/.test(why) ? x.piece !== "r" || rights(after) >= rights(g)
          : gift ? !gifts.some((f) => PIECE_NAMES[f.piece] === gift[1] && PIECE_NAMES[f.captured!] === gift[2] && f.to === gift[3])
          : gifts.length && falseClaim(g.fen(), x.lan, []) === "no reason" ? `it gives away ${gifts[0].to}`
          : /^That is an even trade/.test(why) ? !x.captured || WORTH[x.captured] !== WORTH[x.piece] || !after.moves({ verbose: true }).some((n) => n.captured && n.to === x.to)
          : /^That saves the/.test(why) ? !chased || !why.includes(` ${PIECE_NAMES[x.piece]} `)
          : /has moved before/.test(why) ? (home?.type === x.piece && home.color === x.color) || chased || Boolean(x.captured) || !fresh
          : /^A pawn at the edge/.test(why) ? x.piece !== "p" || !/[ah]/.test(x.to[0])
          : /^So early/.test(why) ? x.piece !== "q"
          : /^You can play that/.test(why) ? falseClaim(g.fen(), x.lan, []) !== "no reason" || chased
          : falseClaim(g.fen(), x.lan, []);
        kinds.add(why.replace(/[a-h][1-8]/g, "#"));
        if (fault) ok(`${o.id} after ${path.map((n) => n.san).join(" ")}, ${x.san}: "${why}" is true (${fault})`, false);
      }
    }
    walk(o, [...path, node], node.replies);
  }
};
for (const o of OPENINGS) walk(o, [], o.tree);
ok(`${slips} other moves, each with its reason`, slips > 1000 && kinds.size > 15);
console.log(`  ${notes} notes, ${slips} other moves with ${kinds.size} different reasons`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All opening checks passed");
