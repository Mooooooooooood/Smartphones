/**
 * Questions on a board: what counts as right, what follows, and what is said about a wrong answer. Then the small games of
 * the Academy: every task is solved again by other means than those that made it. `npm run test:drills`
 */
import { Chess, type Square } from "chess.js";
import { ALL_LESSONS } from "@/content/academy";
import { loadPuzzles } from "@/content/puzzles";
import { drill, SKILLS, type Kit } from "@/domain/academy/drills";
import { learn, movesToGo, solve, strongest, toughest, winners } from "@/domain/academy/endgames";
import { boardOf } from "@/domain/chess/men";
import { answer, begin, rightAnswer, underWay, way, type Stand, type Task } from "@/domain/training/task";

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, got?: unknown) => {
  if (cond) pass++;
  else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`); }
};
const board = (s?: Stand) => s?.fen.split(" ")[0];

// ---- A line of moves ----
const fork: Task = { kind: "move", ask: "", fen: "r3k3/pp3ppp/5n2/1N6/8/8/PP3PPP/4K2R w - - 0 1", line: ["b5c7", "e8d7", "c7a8"] };
const first = answer(fork, begin(fork), "b5c7");
ok("the right move goes on with the opponent's answer", first.right && !first.done && first.then?.last === "e8d7" && board(first.then) === "r7/ppNk1ppp/5n2/8/8/8/PP3PPP/4K2R", first);
const second = answer(fork, first.then!, "c7a8");
ok("the last move of the line solves it", second.right && !!second.done && !second.then && board(second.stand) === "N7/pp1k1ppp/5n2/8/8/8/PP3PPP/4K2R", second);
const lost = answer(fork, begin(fork), "b5a7");
ok("a wrong move shows the answer that punishes it", !lost.right && lost.then?.last === "a8a7" && /takes/.test(lost.why ?? ""), lost);
const idle = answer(fork, begin(fork), "h1g1");
ok("a move that only misses the chance is told what to look for", !idle.right && !idle.then && /two pieces at once/.test(idle.why ?? ""), idle);
ok("the way is the next move of the line", way(fork, begin(fork)).join() === "b5,c7" && way(fork, first.then!).join() === "c7,a8");

const mate: Task = { kind: "move", ask: "", fen: "7k/8/6K1/8/8/8/8/R6Q w - - 0 1", line: ["a1a8"] };
ok("every checkmate is right", !!answer(mate, begin(mate), "h1a8").done && !!answer(mate, begin(mate), "a1a8").done);

const step: Task = { kind: "move", ask: "", fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", line: ["e2e4"], also: ["e2e3"], no: "Only the pawn can do that." };
ok("another first move can be as good", !!answer(step, begin(step), "e2e3").done && !!answer(step, begin(step), "e2e4").done);
ok("a harmless wrong move gets the words of the task", answer(step, begin(step), "e1d2").why === "Only the pawn can do that.", answer(step, begin(step), "e1d2"));

// ---- Squares ----
const one: Task = { kind: "tap", ask: "", fen: "8/8/8/8/8/8/8/8 w - - 0 1", squares: ["e4", "d4"], no: (s) => `${s} is at the edge.` };
ok("one of the squares is enough", !!answer(one, begin(one), "d4").done);
ok("a wrong square gets its own words", answer(one, begin(one), "a1").why === "a1 is at the edge.");
const every: Task = { ...one, all: true, no: "No." };
const half = answer(every, begin(every), "e4");
ok("all of the squares: one isn't enough", half.right && !half.done && half.stand.found.join() === "e4", half);
ok("the same square twice counts once", !answer(every, half.stand, "e4").done);
ok("the last one solves it", !!answer(every, half.stand, "d4").done);
ok("help points at one that is missing", way(every, half.stand).join() === "d4");

// ---- Answers to choose from ----
const pick: Task = { kind: "pick", ask: "", fen: "8/8/8/8/8/8/8/8 w - - 0 1", choices: [{ say: "Stalemate", no: "The king is in check." }, { say: "Checkmate" }] };
ok("the choice without a fault is right", !!answer(pick, begin(pick), "1").done && !answer(pick, begin(pick), "0").right && answer(pick, begin(pick), "0").why === "The king is in check.");

const two: Task = { ...every, fen: "8/8/8/8/3Bn3/8/8/8 w - - 0 1" };
ok("the right answer in words", rightAnswer(pick, begin(pick)) === "“Checkmate”" && rightAnswer(one, begin(one)) === "e4 or d4" && rightAnswer(fork, begin(fork)) === "knight from b5 to c7" && rightAnswer(two, begin(two)) === "the knight on e4 and the bishop on d4", rightAnswer(two, begin(two)));

// ---- Stars to collect: the shortest way counts ----
const stars: Task = { kind: "trail", ask: "", fen: "8/8/8/8/8/8/8/N7 w - - 0 1", stars: ["b3", "c5"] };
const start = begin(stars);
ok("a knight needs two moves for two stars", start.rest.length === 2 && way(stars, start).join() === "a1,b3", start);
const one1 = answer(stars, start, "a1b3");
ok("the first star is collected, and White moves again", one1.right && !one1.done && !one1.then && one1.stand.found.join() === "b3" && one1.stand.fen.split(" ")[1] === "w", one1);
ok("what is left is said", underWay(stars, one1.stand) === "1 star to go. 1 move is enough.", underWay(stars, one1.stand));
ok("the last star ends it", !!answer(stars, one1.stand, "b3c5").done);
const detour = answer(stars, start, "a1c2");
ok("a detour is wrong, and the numbers say why", !detour.right && /From there you need \d more moves\. 1 is enough\./.test(detour.why ?? ""), detour);
const wall: Task = { kind: "trail", ask: "", fen: "8/8/8/8/p7/8/8/R7 w - - 0 1", stars: ["a5"] };
ok("a pawn in the way costs a move", begin(wall).rest.length === 2, begin(wall));

// ---- Against the computer ----
for (const [kind, moves] of [["q", 10], ["r", 16], ["p", 19]] as const) {
  const table = solve(kind);
  learn(kind, table);
  const won = table.subarray(0, 1 << 18);
  ok(`king and ${kind}: the longest win takes ${moves} moves, as every handbook says`, Math.max(...Array.from({ length: 64 }, (_, i) => won.subarray(i << 12, (i + 1) << 12).reduce((a, b) => Math.max(a, b), 0))) >> 1 === moves);
  if (kind === "p") ok("124,960 won positions with a pawn and the move, as the literature counts them", won.reduce((n, v) => n + Number(v > 0), 0) === 124_960);
}
const queen: Task = { kind: "win", ask: "", fen: "8/8/8/8/4k3/8/8/K6Q w - - 0 1" };
let stand = begin(queen);
let moves = 0;
for (; moves < 12; moves++) {
  const v = answer(queen, stand, strongest(stand.fen)!);
  if (!v.right || v.done) { stand = v.stand; break; }
  ok("every good move brings checkmate closer", movesToGo(v.then!.fen) < movesToGo(stand.fen) || movesToGo(stand.fen) === 0);
  stand = v.then!;
}
ok("perfect play ends in checkmate", boardOf(stand.fen).isCheckmate() && moves < 10, stand);
const stale: Task = { kind: "win", ask: "", fen: "k7/8/2K5/1Q6/8/8/8/8 w - - 0 1" };
ok("stalemate is wrong", /stalemate/.test(answer(stale, begin(stale), "b5b6").why ?? ""), answer(stale, begin(stale), "b5b6"));
const gift = answer(queen, begin(queen), "h1h4");
ok("a slow move is allowed, and the king answers", gift.right && !gift.done && Boolean(gift.then), gift);
const lostQueen = answer(queen, begin(queen), "h1e1");
ok("check from anywhere is allowed", lostQueen.right, lostQueen);
const close: Task = { kind: "win", ask: "", fen: "8/8/8/8/4k3/8/8/K5Q1 w - - 0 1" };
const taken = answer(close, begin(close), "g1e3");
ok("a queen that can be taken is wrong, and the king takes her", !taken.right && taken.then?.last === "e4e3" && /isn't safe/.test(taken.why ?? ""), taken);
const home: Task = { kind: "win", ask: "", fen: "8/8/3k4/8/8/4K3/3P4/8 w - - 0 1" };
const push = answer(home, begin(home), "d2d4");
ok("pushing too early lets the win slip, and the board shows how", !push.right && push.then?.last === toughest(push.stand.fen) && /doesn't get through/.test(push.why ?? ""), push);
ok("one winning move is enough where only one is asked for", !!answer({ ...home, only: true }, begin(home), "e3d4").done);

// ---- The small games ----
type Men = Record<string, string>;
const FILES = "abcdefgh";
const BOARD = [...FILES].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r));
const menIn = (fen: string): Men => Object.fromEntries(fen.split(" ")[0].split("/").flatMap((row, i) => { let x = 0; return [...row].flatMap((c) => (Number(c) ? ((x += Number(c)), []) : [[FILES[x++] + (8 - i), c]])); }));
const white = (man: string) => man === man.toUpperCase();
const gap = (a: string, b: string) => [b.charCodeAt(0) - a.charCodeAt(0), Number(b[1]) - Number(a[1])];
/** Does the man on `from` attack `to`? Own geometry, no chess library. */
function hits(men: Men, from: string, to: string): boolean {
  const man = men[from];
  const [dx, dy] = gap(from, to);
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
  if (!ax && !ay) return false;
  const kind = man.toLowerCase();
  if (kind === "n") return ax * ay === 2;
  if (kind === "k") return ax < 2 && ay < 2;
  if (kind === "p") return ax === 1 && dy === (white(man) ? 1 : -1);
  if (!((kind !== "b" && (!ax || !ay)) || (kind !== "r" && ax === ay))) return false;
  for (let i = 1; i < Math.max(ax, ay); i++) if (men[FILES[FILES.indexOf(from[0]) + Math.sign(dx) * i] + (Number(from[1]) + Math.sign(dy) * i)]) return false;
  return true;
}
const attackers = (men: Men, to: string, side: boolean) => Object.keys(men).filter((s) => white(men[s]) === side && hits(men, s, to));
const same = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
const find = (men: Men, man: string) => Object.keys(men).filter((s) => men[s] === man);
const load = (fen: string) => new Chess(fen, { skipValidation: true });
const all = (fen: string) => load(fen).moves({ verbose: true }).map((m) => ({ ...m, uci: m.lan }));
const points = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as Record<string, number>;
/** The pawn runs and does nothing else; does Black's king take it, or the queen right after? */
function caught(fen: string, pawn: string): boolean {
  const game = load(fen);
  const at = (s: string) => game.get(s as Square);
  if (game.turn() === "b") return game.moves({ verbose: true }).some((m) => m.piece === "k" && (m.to === pawn || caught(m.after, pawn)));
  if (at(pawn)?.type === "q") return false;
  const ahead = pawn[0] + (Number(pawn[1]) + (pawn[1] === "2" && !at(pawn[0] + "3") && !at(pawn[0] + "4") ? 2 : 1));
  if (at(ahead)) return true;
  game.remove(pawn as Square);
  game.put({ type: ahead[1] === "8" ? "q" : "p", color: "w" }, ahead as Square);
  const next = game.fen().replace(" w ", " b ");
  return ahead[1] === "8" ? attackers(menIn(next), ahead, false).length > 0 && !attackers(menIn(next), ahead, true).length : caught(next, ahead);
}
/** Can all stars be collected in so many moves? Every way is tried. */
function reachable(fen: string, stars: string[], moves: number): boolean {
  let now = new Map([[fen + stars, { fen, stars }]]);
  for (let n = 0; n < moves; n++) now = new Map([...now.values()].flatMap((s) => all(s.fen).map((m) => ({ fen: m.after.replace(" b ", " w ").replace(/ \d+ \d+$/, " 0 1"), stars: s.stars.filter((x) => x !== m.to) }))).map((s) => [s.fen + s.stars, s]));
  return [...now.values()].some((s) => !s.stars.length);
}

type Of<K extends Task["kind"]> = Extract<Task, { kind: K }>;
const chosen = (t: Task) => (t as Of<"pick">).choices.find((c) => !c.no)!.say;
const no = (t: Task, s: string) => { const said = (t as Of<"tap">).no; return typeof said === "string" ? said : said(s); };
const rights = (t: Task) => { const { line, also = [] } = t as Of<"move">; return [...new Set([line[0], ...also])]; };
const mine = (t: Task) => t.fen.split(" ")[1] === "w";
/** What each skill asks, answered once more. True or false for a task as a whole. */
const AGAIN: Record<string, (t: Task, men: Men) => boolean> = {
  coordinates: (t) => (t.kind === "tap" ? t.ask === `Tap ${t.squares[0]}.` && t.squares.length === 1 : chosen(t) === t.show?.[0]),
  "how-pieces-move": (t) => { const n = begin(t).rest.length; return n > 1 && n < 4 && t.ask.includes(` in ${n} moves`) && reachable(t.fen, (t as Of<"trail">).stars, n) && !reachable(t.fen, (t as Of<"trail">).stars, n - 1); },
  captures: (t) => { const takes = all(t.fen).filter((m) => m.captured); return takes.length === 1 && rights(t).join() === takes[0].uci && t.ask.includes("in passing") === takes[0].flags.includes("e"); },
  check: (t, men) => {
    const by = attackers(men, find(men, mine(t) ? "K" : "k")[0], !mine(t));
    if (t.kind === "tap") return by.length > 0 && same(t.squares, by);
    const kind = t.ask.includes("Take") ? (m: { to: string }) => m.to === by[0] : t.ask.includes("Step") ? (m: { to: string; piece: string }) => m.piece !== "k" && m.to !== by[0] : (m: { piece: string; captured?: string }) => m.piece === "k" && !m.captured;
    const fits = all(t.fen).filter(kind).map((m) => m.uci);
    // Every move of the right sort counts, unless something else is wrong with it.
    return by.length === 1 && rights(t).every((u) => fits.includes(u)) && fits.every((u) => rights(t).includes(u) || !/That helps as well/.test(answer(t, begin(t), u).why ?? ""));
  },
  checkmate: (t) => (t.kind === "move" ? all(t.fen).find((m) => m.uci === t.line[0])!.san.includes("#") : load(t.fen).inCheck() && (chosen(t) === "Checkmate") === load(t.fen).isCheckmate()),
  castling: (t, men) => {
    const long = t.ask.includes("a1");
    const blocked = (long ? ["b1", "c1", "d1"] : ["f1", "g1"]).some((s) => men[s]);
    const check = attackers(men, "e1", false).length > 0;
    const crossed = (long ? ["d1", "c1"] : ["f1", "g1"]).some((s) => attackers(men, s, false).length);
    const allowed = all(t.fen).some((m) => m.san.startsWith("O-O") && m.san.startsWith("O-O-O") === long);
    const said = chosen(t);
    return (said === "Yes") === allowed && Number(blocked) + Number(check) + Number(crossed) === Number(!allowed) && (allowed || (said === "Way blocked" ? blocked : said === "King in check" ? check : crossed));
  },
  promotion: (t) => {
    const queens = all(t.fen).filter((m) => m.promotion === "q");
    const safe = queens.filter((m) => !all(m.after).some((n) => n.to === m.to) && !load(m.after).isStalemate());
    // A queen may be safe and the move still lose something else: then the reason says what.
    return safe.length > 0 && rights(t).every((u) => safe.some((m) => m.uci === u)) && safe.every((m) => rights(t).includes(m.uci) || !/Bring a pawn/.test(answer(t, begin(t), m.uci).why ?? ""));
  },
  stalemate: (t) => { const g = load(t.fen); return chosen(t) === (g.isCheckmate() ? "Checkmate" : g.isStalemate() ? "Stalemate" : "It goes on"); },
  "t1-piece-values": (t, men) => {
    if (t.show) {
      const [from, to] = t.show;
      const d = points[men[to].toLowerCase()] - points[men[from].toLowerCase()];
      return hits(men, from, to) && attackers(men, to, false).length === 1 && chosen(t) === (d > 0 ? "Good" : d < 0 ? "Bad" : "Even");
    }
    const d = Object.values(men).reduce((sum, m) => sum + points[m.toLowerCase()] * (white(m) ? 1 : -1), 0);
    return chosen(t) === (d > 0 ? "White" : d < 0 ? "Black" : "Both the same");
  },
  "t1-hanging-pieces": (t, men) => t.kind === "move" || same(t.squares, Object.keys(men).filter((s) => white(men[s]) !== mine(t) && /[nbrq]/i.test(men[s]) && !attackers(men, s, !mine(t)).length)),
  "t1-pins": (t, men) => {
    if (t.kind === "move") return true;
    const king = find(men, mine(t) ? "k" : "K")[0];
    const held = Object.keys(men).filter((s) => { const rest = { ...men }; delete rest[s]; return s !== king && white(men[s]) !== mine(t) && attackers(rest, king, mine(t)).length > attackers(men, king, mine(t)).length; });
    return same(t.squares, held);
  },
  "t2-center": (t, men) => same((t as Of<"tap">).squares, attackers(men, t.show![0], mine(t))) && t.ask.includes(` ${t.show![0]}.`) && t.ask.includes(`${(t as Of<"tap">).squares.length}.`),
  "t2-develop": (t) => {
    const out = all(t.fen).filter((m) => (m.piece === "n" || m.piece === "b") && m.from[1] === (m.color === "w" ? "1" : "8"));
    return rights(t).every((u) => out.some((m) => m.uci === u && !/[ah]/.test(m.to))) && out.every((m) => rights(t).includes(m.uci) || !/That can wait/.test(answer(t, begin(t), m.uci).why ?? ""));
  },
  "t2-castle-early": (t, men) => {
    if (t.kind === "move") return same(rights(t), all(t.fen).filter((m) => m.san.startsWith("O-O")).map((m) => m.uci));
    const home = mine(t) ? "1" : "8";
    return same(t.squares, [`f${home}`, `g${home}`].filter((s) => men[s])) && men[`e${home}`].toLowerCase() === "k" && men[`h${home}`].toLowerCase() === "r";
  },
  "t2-open-files": (t, men) => {
    const open = [...FILES].filter((f) => !Object.keys(men).some((s) => s[0] === f && /p/i.test(men[s])));
    return open.length === 1 && (t.kind === "tap" ? t.squares.length === 8 && t.squares.every((s) => s[0] === open[0]) : rights(t).every((u) => men[u.slice(0, 2)].toLowerCase() === "r" && u[2] === open[0] && u[0] !== open[0]));
  },
  "t2-active-bishops": (t, men) => {
    const n = (s: string) => load(t.fen).moves({ square: s as Square }).length;
    const [best, second, ...more] = find(men, mine(t) ? "B" : "b").sort((a, b) => n(b) - n(a));
    return !more.length && n(best) > n(second) + 2 && same((t as Of<"tap">).squares, [best]) && t.why!.includes(`${best} reaches ${n(best)} `);
  },
  "t2-pawn-structure": (t, men) => {
    const light = /white/.test(t.ask);
    const pawns = find(men, light ? "P" : "p");
    const files = (s: string) => pawns.filter((p) => p !== s).map((p) => Math.abs(gap(p, s)[0]));
    const right = /isolated/.test(t.ask) ? pawns.filter((s) => !files(s).includes(1)) : /doubled/.test(t.ask) ? pawns.filter((s) => files(s).includes(0))
      : pawns.filter((s) => !find(men, light ? "p" : "P").some((e) => Math.abs(gap(s, e)[0]) < 2 && gap(s, e)[1] * (light ? 1 : -1) > 0));
    return same((t as Of<"tap">).squares, right);
  },
  "t2-outposts": (t, men) => same((t as Of<"tap">).squares, BOARD.filter((s) => /[56]/.test(s[1]) && !men[s] && attackers(men, s, true).some((a) => men[a] === "P") && !find(men, "p").some((e) => Math.abs(gap(s, e)[0]) === 1 && gap(s, e)[1] > 0))),
  "t3-king-activity": (t, men) => { const n = begin(t).rest.length; const [x, y] = gap(find(men, "K")[0], (t as Of<"trail">).stars[0]); return n > Math.max(Math.abs(x), Math.abs(y)) && !reachable(t.fen, (t as Of<"trail">).stars, n - 1); },
  "t3-opposition": (t) => winners(t.fen).length === 1,
  "t3-square-rule": (t, men) => (chosen(t) === "He catches it") === caught(t.fen, find(men, "P")[0]),
  "t3-king-pawn": (t) => movesToGo(t.fen) > 2,
  "t3-promotion": (t, men) => same((t as Of<"tap">).squares, find(men, "P").filter((p) => !caught(t.fen, p))),
  "t3-queen-mate": (t) => movesToGo(t.fen) > 0,
  "t3-rook-mate": (t) => movesToGo(t.fen) > 0,
};
const THEMES = ["t1-forks", "t1-skewers", "t1-discovered-attacks", "t1-removing-the-defender", "t1-mate-in-one"]; // puzzles, checked by test:puzzles and Stockfish

ok("every lesson has its game", same(SKILLS, ALL_LESSONS.map((l) => l.id)), SKILLS.filter((s) => !ALL_LESSONS.some((l) => l.id === s)));
let seed = Number(process.argv[2] ?? 1);
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const kit: Kit = { random, book: await loadPuzzles(), rating: 400 };
const made: { ms: number; again: () => void }[] = [];
for (const skill of SKILLS) {
  const wrong: string[] = [];
  const EACH = /how-pieces|king-activity/.test(skill) ? 30 : 100; // stars take long to count again
  const fault = (t: Task, what: string) => { if (wrong.length < 4) wrong.push(`${what}: ${t.ask} ${t.fen} ${JSON.stringify(t).slice(0, 300)}`); };
  const boards = new Set<string>();
  for (let i = 0; i < EACH; i++) {
    const [from, how] = [seed, { ...kit, rating: 400 + (i % 5) * 300, short: i % 3 === 2 }];
    const began = performance.now();
    const t = drill(skill, how);
    made.push({ ms: performance.now() - began, again: () => { seed = from; drill(skill, how); } });
    boards.add(t.fen + t.ask + (t.show ?? "") + (t.kind === "trail" ? t.stars : ""));
    const men = menIn(t.fen);
    if (!THEMES.includes(skill) && !AGAIN[skill](t, men)) fault(t, "solved differently");

    // What is said: short enough for two lines below the board, and never a placeholder.
    const sayings = [t.why, ...(t.kind === "pick" ? t.choices.map((c) => c.no) : t.kind === "tap" ? BOARD.filter((s) => !t.squares.includes(s)).map((s) => no(t, s)) : [])].filter((s) => s !== undefined);
    const odd = /!|undefined|NaN|\bnull\b|\bm[ae]n\b/; // beginners know pieces, not "men"
    if (t.ask.length > 80 || odd.test(t.ask)) fault(t, "the question");
    for (const s of sayings) if (s.length > 90 || s.length < 5 || odd.test(s)) fault(t, `said "${s}" (${s.length})`);
    if (t.kind === "pick" && (t.choices.filter((c) => !c.no).length !== 1 || new Set(t.choices.map((c) => c.say)).size !== t.choices.length)) fault(t, "the choices");
    if (t.kind === "tap" && !t.squares.length) fault(t, "no square");

    // The way that is shown leads to the end.
    let now = begin(t);
    let last: ReturnType<typeof answer> | undefined;
    for (let n = 0; n < 30 && !last?.done; n++) {
      const lit = way(t, now);
      const uci = t.kind === "pick" ? String(t.choices.findIndex((c) => !c.no)) : t.kind === "tap" ? lit[0] : (load(now.fen).moves({ square: lit[0] as Square, verbose: true }).find((m) => m.to === lit[1] && (!m.promotion || m.promotion === "q"))?.lan ?? "none");
      if (uci === "none") { fault(t, `the way isn't legal: ${lit}`); break; }
      last = answer(t, now, uci);
      if (!last.right) { fault(t, `the way is called wrong: ${last.why}`); break; }
      now = last.then ?? last.stand;
      if (!last.done && !underWay(t, now)) fault(t, "nothing said under way");
    }
    if (!last?.done) fault(t, "the way doesn't end");
    if (!rightAnswer(t, begin(t)) || /undefined/.test(rightAnswer(t, begin(t)))) fault(t, "no right answer in words");

    // Wrong moves get a reason, and what is shown for it is legal.
    if (t.kind === "move" || t.kind === "win" || t.kind === "trail") {
      const legal = all(t.fen);
      for (let n = 0; n < 5; n++) {
        const m = legal[Math.floor(random() * legal.length)];
        const v = answer(t, begin(t), m.uci);
        if (v.right) continue;
        if (!v.why || v.why.length > 90 || /!|undefined|NaN/.test(v.why)) fault(t, `${m.uci} gets "${v.why}" (${v.why?.length})`);
        if (v.then && !all(m.after).some((r) => r.uci === v.then!.last)) fault(t, `${v.then.last} isn't an answer to ${m.uci}`);
      }
    }
  }
  ok(`${skill}: ${EACH} tasks, solved again`, !wrong.length, wrong);
  ok(`${skill}: hardly ever the same one twice`, boards.size >= EACH * (skill.startsWith("t2-") ? 0.35 : 0.5), boards.size);
}
// The slowest ones once more: the best of five times is the task's own, not what else the machine was doing.
const time = (f: () => void) => { const began = performance.now(); f(); return performance.now() - began; };
const slowest = Math.max(...made.sort((a, b) => b.ms - a.ms).slice(0, 20).map((m) => Math.min(...[1, 2, 3, 4, 5].map(() => time(m.again)))));
ok("a new task is there at once", slowest < 100, `${Math.round(slowest)} ms`);
console.log(`  ${SKILLS.length} skills, the slowest task made in ${Math.round(slowest)} ms`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ Every question answers as it should");
