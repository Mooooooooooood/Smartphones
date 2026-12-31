/**
 * Every lesson, step by step: positions and moves are legal, help always leads to the answer, every wrong answer gets a
 * reason, and what the words claim about a board is true on it. Whether a taught move is a good one is Stockfish's
 * question (answersCheck.mts), and the small game at the end has its own check (drillCheck.mts). `npm run test:lessons`
 */
import { readFileSync } from "node:fs";
import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import { ALL_LESSONS, lessonById, type Step } from "@/content/academy";
import { CAST } from "@/content/guides";
import { THEME_LABELS } from "@/content/puzzles";
import { SKILLS } from "@/domain/academy/drills";
import { learn, movesToGo, solve, winners } from "@/domain/academy/endgames";
import { boardOf, WORTH } from "@/domain/chess/men";
import { uciOf } from "@/domain/chess/search";
import { legal, pinned, play } from "@/domain/puzzles/explain";
import { answer, begin, way, type Stand, type Task } from "@/domain/training/task";

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, got?: unknown) => {
  if (cond) pass++;
  else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`); }
};
learn("p", solve("p"));
learn("q", solve("q"));
learn("r", solve("r"));

// ---- The words ----
const SQUARE = /^[a-h][1-8]$/;
const SQUARES = [..."abcdefgh"].flatMap((f) => [..."12345678"].map((r) => f + r));
/** Two lines on the smallest iPhone. What a lesson says about a wrong move comes from explain.ts, which has its own limit. */
const TWO_LINES = 90;
const plain = (where: string, text: string, most: number) => {
  ok(`${where}: at most ${most} characters`, text.length <= most && text.length > 1, `${text} (${text.length})`);
  ok(`${where}: plain words`, !/[!–—…]|\bm[ae]n\b|\b[KQRBN]x?[a-h][1-8]|\bO-O\b|\b[a-h]x[a-h][1-8]|\d\.\s*[a-h][1-8]|undefined/.test(text), text);
};

// ---- The steps ----
const said = (task: Task, stand: Stand) => (task.kind === "tap" ? SQUARES : task.kind === "pick" ? task.choices.map((_, i) => String(i)) : legal(boardOf(stand.fen)).map(uciOf));
const right = (task: Task, stand: Stand) => said(task, stand).filter((s) => answer(task, stand, s).right);

function solvedByHelp(where: string, task: Task) {
  let stand = begin(task);
  for (let turn = 0; turn < 20; turn++) {
    const [from, to] = way(task, stand);
    const options = said(task, stand);
    const next = task.kind === "pick" ? right(task, stand)[0] : task.kind === "tap" ? from : options.find((u) => u.startsWith(from + to) && (!u[4] || u[4] === "q"));
    if (!next) return ok(`${where}: help shows a possible move`, false, way(task, stand));
    for (const s of options) {
      const v = answer(task, stand, s);
      if (!v.right && !(v.why && v.why.length <= TWO_LINES)) ok(`${where}: ${s} gets a reason of two lines`, false, v.why);
    }
    const v = answer(task, stand, next);
    if (!v.right) return ok(`${where}: help is right`, false, next);
    if (v.done) return ok(`${where}: help leads to the end, and every wrong answer gets a reason`, true);
    stand = v.then ?? v.stand;
  }
  ok(`${where}: help leads to the end`, false);
}

function lines(where: string, step: { fen: string; show?: string[] }, line: string[] = []) {
  ok(`${where}: lit squares exist`, (step.show ?? []).every((s) => SQUARE.test(s)), step.show);
  const game = boardOf(step.fen);
  for (const uci of line) {
    if (!legal(game).some((m) => uciOf(m) === uci)) return ok(`${where}: ${uci} is a legal move`, false, game.fen());
    play(game, uci);
  }
  ok(`${where}: the moves are legal`, true);
}

ok("the ids that saved progress points to are all there", SKILLS.every(lessonById) && ALL_LESSONS.length === 30 && new Set(ALL_LESSONS.map((l) => l.id)).size === 30);
for (const lesson of ALL_LESSONS) {
  const { id, steps } = lesson;
  ok(`${id}: somebody teaches it, and its small game exists`, lesson.guide in CAST && SKILLS.includes(id));
  ok(`${id}: its puzzles exist`, !lesson.theme || lesson.theme in THEME_LABELS, lesson.theme);
  plain(`${id}: title`, lesson.title, 26);
  ok(`${id}: starts with a word of explanation`, steps[0].kind === "talk");
  ok(`${id}: the player does it at least twice, in at most seven steps`, steps.filter((s) => s.kind !== "talk" && s.kind !== "demo").length >= 2 && steps.length <= 7, steps.length);
  steps.forEach((step, i) => {
    const where = `${id} ${i + 1}`;
    if (step.kind === "talk") {
      plain(`${where}: title`, step.title, 32);
      return plain(`${where}: text`, step.text, 170);
    }
    plain(`${where}: question`, step.ask, 80);
    if (step.kind === "demo") {
      plain(`${where}: note`, step.note, TWO_LINES);
      return lines(where, step, step.line);
    }
    for (const text of [step.why, step.hint]) if (text) plain(`${where}: said later`, text, TWO_LINES);
    ok(`${where}: White is to move, unless the question is about Black`, step.fen.split(" ")[1] === "w" || step.kind === "tap" || step.kind === "pick");
    if (step.kind === "move") {
      lines(where, step, step.line);
      for (const other of step.also ?? []) lines(where, step, [other]);
      ok(`${where}: the player has the last word`, step.line.length % 2 === 1);
      ok(`${where}: the end is explained`, Boolean(step.why) || step.line.length > 1 || mate(end(step.fen, step.line)) || Boolean(step.line[0][4]) || !step.no, step);
    }
    if (step.kind === "pick") {
      ok(`${where}: one choice is right`, step.choices.filter((c) => !c.no).length === 1);
      for (const c of step.choices) plain(`${where}: choice`, c.say, 22);
    }
    solvedByHelp(where, step);
  });
}
const picks = ALL_LESSONS.flatMap((l) => l.steps).flatMap((s) => (s.kind === "pick" ? [s.choices.findIndex((c) => !c.no)] : []));
ok("the right choice isn't always in the same place", new Set(picks).size >= 4 && [0, 1, 2, 3].every((n) => picks.filter((p) => p === n).length <= picks.length / 2), picks);

// ---- What the words claim, looked up on the board ----
function end(fen: string, line: string[]) { const game = boardOf(fen); for (const u of line) play(game, u); return game; }
function mate(game: Chess) { return game.isCheckmate(); }
const other = (side: Color): Color => (side === "w" ? "b" : "w");
const men = (game: Chess, side?: Color, kind?: PieceSymbol) => game.board().flat().flatMap((p) => (p && (!side || p.color === side) && (!kind || p.type === kind) ? [p] : []));
const at = (game: Chess, kind: PieceSymbol, side: Color) => men(game, side, kind).map((p) => p.square);
const near = (game: Chess, square: string, side: Color) => game.attackers(square as Square, side).sort().join();
const alone = (game: Chess, side: Color) => men(game, side).filter((p) => p.type !== "k" && !near(game, p.square, side)).map((p) => p.square);
const file = (s: string) => s.charCodeAt(0) - 96;
const row = (s: string) => Number(s[1]);
const steps = (a: string, b: string) => Math.max(Math.abs(file(a) - file(b)), Math.abs(row(a) - row(b)));
const light = (s: string) => (file(s) + row(s)) % 2 === 1;
const from = (fen: string, square: string) => legal(boardOf(fen)).filter((m) => m.from === square).map((m) => m.to as string);
/** Black pawns that could still come to attack `square`, or stand in the way of a pawn on it. */
const chasers = (game: Chess, square: string, reach = 1) => at(game, "p", "b").filter((p) => Math.abs(file(p) - file(square)) === reach && row(p) > row(square));
const passed = (game: Chess) => at(game, "p", "w").filter((p) => !chasers(game, p).length && !chasers(game, p, 0).length);
const outposts = (game: Chess) => SQUARES.filter((s) => (row(s) === 5 || row(s) === 6) && game.attackers(s as Square, "w").some((a) => game.get(a)!.type === "p") && !chasers(game, s).length && game.get(s as Square)?.type !== "p");
const wins = (by: PieceSymbol, of: PieceSymbol) => WORTH[of] - WORTH[by];

/** The step of a lesson that starts with these words, with its board, the board after its line, and the board after its first move. */
function look(id: string, words: string) {
  const step = lessonById(id)!.steps.find((s): s is Exclude<Step, { kind: "talk" }> => s.kind !== "talk" && s.ask.startsWith(words));
  if (!step) throw new Error(`${id} has no step “${words}”`);
  const line = (step.kind === "move" || step.kind === "demo") && step.line ? step.line : [];
  const task = step.kind === "demo" ? undefined : step;
  return { step, task, line, fen: step.fen, game: boardOf(step.fen), first: end(step.fen, line.slice(0, 1)), last: end(step.fen, line), squares: step.kind === "tap" ? [...step.squares].sort().join() : "", choice: step.kind === "pick" ? step.choices.find((c) => !c.no)!.say : "" };
}
type Look = ReturnType<typeof look>;
const claim = (id: string, words: string, what: string, test: (l: Look) => boolean) => ok(`${id} “${words}”: ${what}`, test(look(id, words)));

const [hello] = ALL_LESSONS[0].steps;
ok("the very first words say how to win, who begins and that the sides take turns", hello.kind === "talk" && [/king/, /\bwin\b/, /White begins/, /take turns/].every((r) => r.test(`${hello.title} ${hello.text}`)), hello);
const played = [...readFileSync("ios/App/Tests/PlayTests.swift", "utf8").split("func lessonOne()")[1].split('wait("Camp built")')[0].matchAll(/\("(..)", "(..)"\)/g)].map(([, a, b]) => a + b);
ok("the iPhone test plays the moves of lesson one", played.join() === ALL_LESSONS[0].steps.flatMap((s) => (s.kind === "move" ? s.line : [])).join(), played);
ok("lesson one lights the man it speaks of and where he goes: a newcomer knows no names yet", ALL_LESSONS[0].steps.every((s) => s.kind !== "move" || s.show?.join() === `${s.line[0].slice(0, 2)},${s.line[0].slice(2)}`), ALL_LESSONS[0].steps.map((s) => (s.kind === "move" ? s.show ?? "nothing" : "")));
for (const [words, kind] of [["Your rook", "r"], ["Your bishop", "b"], ["Your queen", "q"], ["Your king", "k"], ["Your knight", "n"]] as const)
  claim("how-pieces-move", words, "only this piece can take the pawn", ({ game, line }) => { const takes = legal(game).filter((m) => m.captured); return takes.length === 1 && takes[0].piece === kind && uciOf(takes[0]) === line[0]; });
claim("how-pieces-move", "Your knight", "nothing but pawns around the knight", ({ game, line }) => SQUARES.filter((s) => steps(s, line[0]) === 1).every((s) => game.get(s as Square)?.type === "p"));
claim("how-pieces-move", "Pawns", "the pawn stood in the way of bishop and queen", ({ game, last }) => !legal(game).some((m) => m.piece === "b" || m.piece === "q") && ["f1", "d1"].every((s) => from(last.fen().replace(" b ", " w "), s).length > 0));

claim("coordinates", "The e-file", "file e and row 4 are lit", ({ step }) => step.show!.length === 15 && step.show!.every((s) => s[0] === "e" || s[1] === "4"));
claim("coordinates", "Tap a1", "a1 is dark", () => !light("a1"));
claim("coordinates", "What is the lit square", "the lit square is the answer", ({ step, choice }) => step.show!.join() === choice);

claim("captures", "The knight stands", "the bishop takes the knight", ({ game, line }) => game.get(line[0].slice(2) as Square)?.type === "n");
claim("captures", "One odd rule", "taken in passing", ({ line, fen }) => legal(end(fen, line.slice(0, 1))).some((m) => uciOf(m) === line[1] && m.captured === "p") && !end(fen, line.slice(0, 1)).get(line[1].slice(2) as Square));
claim("captures", "Black's pawn ran past", "the square behind it is empty", ({ game, line, last }) => !game.get(line[0].slice(2) as Square) && at(last, "p", "b").length === 0);

claim("check", "Your king is in check", "that piece alone gives check", ({ game, squares }) => near(game, "e1", "b") === squares && men(game, "b").length === 4);
claim("check", "Way one", "the rook that gave check is gone", ({ game, line }) => near(game, "e1", "b") === line[0].slice(2) && game.get(line[0].slice(2) as Square)?.type === "r");
claim("check", "Way two", "the queen protects the shield", ({ last, line }) => !last.isCheck() && near(last, line[0].slice(2), "w").includes("d1"));
claim("check", "Way three", "nothing but the king can move, and h3 made his room", ({ game }) => legal(game).length === 1 && from(game.fen().replace("7P/5PP1", "8/5PPP"), "g1").length === 0);

claim("checkmate", "Watch the rook", "checkmate, shut in by his own pawns", ({ last }) => mate(last) && ["f7", "g7", "h7"].every((s) => last.get(s as Square)?.color === "b"));
claim("checkmate", "Your king guards", "checkmate", ({ last }) => mate(last));
claim("checkmate", "The bishop stands behind", "checkmate, and the bishop protects the queen", ({ last }) => mate(last) && near(last, "g7", "w") === "b2");
claim("checkmate", "Black's king is in check", "check, and g7 is free", ({ game, choice }) => game.isCheck() && from(game.fen(), "g8").includes("g7") && choice === "He gets away");

claim("castling", "White castles", "to one side and to the other", ({ last }) => last.get("g1")?.type === "k" && last.get("f1")?.type === "r" && last.get("c8")?.type === "k" && last.get("d8")?.type === "r");
claim("castling", "May White castle", "free way, no check, but f1 is attacked", ({ game, choice }) => !from(game.fen(), "e1").includes("g1") && !game.get("f1") && !game.get("g1") && !game.isCheck() && near(game, "f1", "b") === "a6" && game.getCastlingRights("w").k && choice === "Way attacked");

claim("promotion", "Where does your new queen", "safe on c8, taken on b8", ({ last, fen }) => !near(last, "c8", "b") && near(end(fen, ["b7b8q"]), "b8", "b") === "c8");
claim("promotion", "Which pawn needs", "one pawn needs two moves, the others more", ({ game, squares }) => at(game, "p", "w").filter((s) => row(s) === 6).join() === squares && at(game, "p", "w").every((s) => row(s) <= 6));

claim("stalemate", "Black to move. His king", "stalemate", ({ game }) => game.isStalemate());
claim("stalemate", "Black to move. Checkmate", "stalemate, with a queen more", ({ game, choice }) => game.isStalemate() && choice === "Stalemate" && at(game, "q", "w").length === 1);
claim("stalemate", "Now do it better", "a careless move is stalemate", ({ game, last }) => mate(last) && legal(game).some((m) => end(game.fen(), [uciOf(m)]).isStalemate()));

claim("t1-piece-values", "Which black piece", "the queen", ({ game, squares }) => at(game, "q", "b").join() === squares);
claim("t1-piece-values", "The bishop takes the rook", "five for three", ({ game, choice }) => at(game, "r", "b").every((s) => near(game, s, "w") === "g2" && near(game, s, "b") === "e6") && wins("b", "r") > 0 && choice === "Good");
claim("t1-piece-values", "The queen takes a pawn", "one for nine", ({ game, choice }) => near(game, "d5", "w") === "g2" && near(game, "d5", "b") === "e6" && wins("q", "p") < 0 && choice === "Bad");

claim("t1-hanging-pieces", "No black piece", "the bishop has no protection", ({ game }) => alone(game, "b").includes("d5"));
claim("t1-hanging-pieces", "One of Black's pieces", "one, and only one", ({ game, squares }) => alone(game, "b").join() === squares);
claim("t1-hanging-pieces", "You can take two pieces", "one is free, the king protects the other", ({ game, line }) => { const takes = legal(game).filter((m) => m.captured).map(uciOf); return takes.length === 2 && takes.includes(line[0]) && alone(game, "b").join() === line[0].slice(2) && near(game, "d7", "b") === "e8"; });

const forks = ({ first, line, last }: Look) => { const by = line[0].slice(2, 4), prey = line.at(-1)!.slice(2, 4); return near(first, at(first, "k", "b")[0], "w").includes(by) && near(first, prey, "w").includes(by) && Boolean(first.get(prey as Square)) && first.isCheck() && Boolean(last); };
for (const words of ["One jump", "Your turn", "A pawn", "The queen sees"]) claim("t1-forks", words, "king and prey are attacked at once", forks);

claim("t1-pins", "The knight shields", "the knight is pinned", ({ game }) => pinned(game, "b", "e7"));
claim("t1-pins", "One of Black's pieces", "one is pinned, and only one", ({ game, squares }) => men(game, "b").filter((p) => pinned(game, "b", p.square)).map((p) => p.square).join() === squares);
for (const [words, prey] of [["The rook stands", "e6"], ["You are in check", "f4"]]) claim("t1-pins", words, "the first move pins it", ({ first, game }) => pinned(first, "b", prey as Square) && !pinned(game, "b", prey as Square));
claim("t1-pins", "You are in check", "White's king is attacked", ({ game }) => game.isCheck());

const skewers = ({ first, fen, line }: Look) => { const prey = line.at(-1)!.slice(2, 4); return first.isCheck() && !near(first, prey, "w") && near(end(fen, line.slice(0, 2)), prey, "w") === line[0].slice(2, 4); };
for (const words of ["The king stands in front of his queen", "The king stands in front of his rook", "What stands behind", "Now with a queen"]) claim("t1-skewers", words, "the prey stands behind the king", skewers);

const discovers = ({ first, line }: Look) => { const king = at(first, "k", "b")[0]; return first.isCheck() && !near(first, king, "w").includes(line[0].slice(2, 4)); };
claim("t1-discovered-attacks", "The knight steps aside", "the rook gives check, the knight attacks the queen", (l) => discovers(l) && near(l.first, "a4", "w").includes("c5"));
claim("t1-discovered-attacks", "Open the line", "the rook gives check, the pawn attacks the queen", (l) => discovers(l) && near(l.first, "f6", "w").includes("e5"));
claim("t1-discovered-attacks", "The bishop stands", "check, and the rook sees the other rook", ({ first, game }) => first.isCheck() && near(first, "d8", "w") === "d1" && !near(game, "d8", "w"));

claim("t1-removing-the-defender", "The knight protects", "it alone", ({ game, first }) => near(game, "e5", "b") === "c6" && !near(first, "e5", "b"));
claim("t1-removing-the-defender", "You want to give checkmate", "the king and one knight protect h7, and without the knight it is checkmate", ({ game, fen, line, last }) => near(game, "h7", "b") === `${line[0].slice(2)},g8` && mate(last) && !mate(end(fen, ["d3h7"])));
claim("t1-removing-the-defender", "Or chase him", "the king alone, and the pawn gives check", ({ game, first }) => near(game, "e7", "b") === "f6" && first.isCheck());

for (const words of ["The last row", "The helper", "The two rooks", "The smothered king", "And one from"]) claim("t1-mate-in-one", words, "checkmate", ({ last }) => mate(last));

claim("t2-center", "White steps", "the knight attacks e5", ({ last }) => near(last, "e5", "w") === "f3");
claim("t2-center", "Tap all your pieces", "all of them, and Black has one protector", ({ game, step, squares }) => near(game, "e5", "w") === squares && step.ask.includes(`There are ${squares.split(",").length}.`) && game.attackers("e5", "b").length === 1);

claim("t2-develop", "Every move", "nobody stands between king and rook", ({ last }) => !last.get("f1") && !last.get("g1"));
claim("t2-develop", "Bring out a knight", "eight squares and two of the centre, four from the edge", () => ["f3", "c3"].every((s) => { const to = from(`8/8/8/8/8/${s === "f3" ? "5N2" : "2N5"}/8/8 w - - 0 1`, s); return to.length === 8 && to.filter((t) => ["d4", "e4", "d5", "e5"].includes(t)).length === 2; }) && from("8/8/8/8/8/N7/8/8 w - - 0 1", "a3").length === 4 && from("8/8/8/8/8/7N/8/8 w - - 0 1", "h3").length === 4);
claim("t2-develop", "Now the bishop", "the way is free for castling", ({ last }) => !last.get("f1") && !last.get("g1"));

claim("t2-castle-early", "What stands between", "everything between king and rook", ({ game, squares }) => ["f1", "g1"].filter((s) => game.get(s as Square)).join() === squares && game.get("h1")?.type === "r");
claim("t2-castle-early", "The bishop is still", "only the bishop, and every way out clears the line", ({ game, step, fen }) => !game.get("g1") && step.kind === "move" && [...step.line, ...step.also!].every((u) => !end(fen, [u]).get("f1")));
claim("t2-castle-early", "The way is free", "castling is possible", ({ game }) => from(game.fen(), "e1").includes("g1"));

claim("t2-open-files", "Which file", "the only file without a pawn", ({ game, squares }) => [..."abcdefgh"].filter((f) => !men(game, undefined, "p").some((p) => p.square[0] === f)).join() === squares[0] && squares.split(",").length === 8);
claim("t2-open-files", "Go on to row 7", "two pawns are attacked, and no pawn protects them", ({ last }) => at(last, "p", "b").filter((s) => near(last, s, "w").includes("e7") && !last.attackers(s, "b").some((a) => last.get(a)!.type === "p")).length >= 2);

claim("t2-active-bishops", "Which of your bishops", "e3 reaches more squares, and the pawns named stand on light ones", ({ fen, squares }) => from(fen, squares).length > from(fen, "e2").length && !light("e3") && light("d3") && light("e4"));
claim("t2-active-bishops", "Your bishop on c1", "a pawn on e3 would shut it in", ({ fen }) => !from(end(fen, ["e2e3"]).fen().replace(" b ", " w "), "c1").includes("f4"));
claim("t2-active-bishops", "Your bishop walks", "light squares, like its pawns", () => light("e2") && light("d3") && light("f3"));

claim("t2-pawn-structure", "This pawn has no friend", "none on the next files", ({ game }) => !at(game, "p", "b").some((s) => Math.abs(file(s) - 4) === 1));
claim("t2-pawn-structure", "Two white pawns", "the only two on one file", ({ game, squares }) => { const pawns = at(game, "p", "w"); return pawns.filter((p) => pawns.some((q) => q !== p && q[0] === p[0])).sort().join() === squares && pawns.filter((p) => !squares.includes(p)).join() === "a2,f2,g2,h2"; });
claim("t2-pawn-structure", "No black pawn", "a passed pawn", ({ game }) => passed(game).join() === "d5");
claim("t2-pawn-structure", "One white pawn", "one, and only one", ({ game, squares }) => passed(game).join() === squares && at(game, "p", "w").filter((p) => p !== squares).join() === "a4,e4,g2");

claim("t2-outposts", "White's pawn protects", "an outpost", ({ game }) => outposts(game).includes("e5"));
claim("t2-outposts", "Where is an outpost", "one, and only one, with two pawns to protect it", ({ game, squares }) => outposts(game).join() === squares && game.attackers(squares as Square, "w").length === 2);
claim("t2-outposts", "Bring your knight", "one jump from there, and no other way is as short", ({ fen, line, game }) => outposts(game).join() === "e5" && from(fen, "d2").filter((s) => from(end(fen, [`d2${s}`]).fen().replace(" b ", " w "), s).includes("e5") && !near(end(fen, [`d2${s}`]), s, "b")).join() === line[0].slice(2));

claim("t3-king-activity", "No queens left", "no queens, and the king stands in the middle", ({ game, last }) => !men(game, undefined, "q").length && last.get("d4")?.type === "k");
claim("t3-king-activity", "Your king reaches", "in so many moves, more than the straight way", ({ task, step, game }) => { const n = begin(task!).rest.length; return step.ask.includes(` in ${n} moves`) && n > steps(at(game, "k", "w")[0], "g3"); });

const facing = (game: Chess) => { const [a, b] = [at(game, "k", "w")[0], at(game, "k", "b")[0]]; return a[0] === b[0] && Math.abs(row(a) - row(b)) === 2; };
claim("t3-opposition", "One square lies", "face to face, Black to move, and White gets past", ({ game, last, step }) => facing(game) && game.turn() === "b" && step.show!.join() === "d5" && row(at(last, "k", "w")[0]) === 5);
for (const words of ["Only one step", "Once more"]) claim("t3-opposition", words, "one move wins, and the kings face each other after it", ({ fen }) => winners(fen).length === 1 && facing(end(fen, winners(fen))));

const race = (game: Chess, pawn: string) => { const to = pawn[0] + "8"; return { pawn: 8 - row(pawn), king: steps(at(game, "k", "b")[0], to) }; };
claim("t3-square-rule", "Draw a square", "corners at the pawn, the last row and four files away", ({ game, step }) => race(game, "h4").pawn === 4 && step.show!.length === 15 && step.show!.every((s) => ((file(s) === 4 || file(s) === 8) && row(s) >= 4) || ((row(s) === 4 || row(s) === 8) && file(s) >= 4)) && !step.show!.some((s) => steps(at(game, "k", "b")[0], s) <= 1) && movesToGo(game.fen()) > 0);
for (const step of lessonById("t3-square-rule")!.steps) if (step.kind === "pick") {
  const game = boardOf(step.fen), pawn = at(game, "p", "w")[0], { pawn: p, king: k } = race(game, pawn);
  ok(`t3-square-rule ${pawn}: the numbers and the end of the race`, step.why!.startsWith(`The pawn needs ${p} steps, the king ${k}.`) && (movesToGo(step.fen) > 0) === (step.choices.find((c) => !c.no)!.say === "It gets through") && step.show!.join() === `${pawn[0]}8`, { p, k, go: movesToGo(step.fen) });
}

claim("t3-square-rule", "Black's pawn runs", "one step only brings the king to the last row in time", ({ game, line, step }) => { const pawn = at(game, "p", "b")[0], n = row(pawn) - 1; return from(step.fen, at(game, "k", "w")[0]).filter((s) => steps(s, `${pawn[0]}1`) <= n).join() === line[0].slice(2) && step.why!.includes(`${n} steps to ${pawn[0]}1`); });

claim("t3-king-pawn", "The king steps", "nobody stops the pawn", ({ last }) => movesToGo(last.fen().replace(" b ", " w ")) > 0);
claim("t3-king-pawn", "Which move keeps", "a real choice", ({ game }) => { const n = winners(game.fen()).length; return n > 0 && n <= legal(game).length / 2; });

claim("t3-promotion", "White moves. One pawn", "one can't be caught, by three steps to four", ({ game, squares, step }) => { const free = at(game, "p", "w").filter((s) => { const { pawn, king } = race(game, s); return s[0] !== at(game, "k", "b")[0][0] && king > pawn; }); const { pawn, king } = race(game, "g5"); return free.join() === squares && step.kind === "tap" && step.why === `It needs ${pawn} steps to the last row, and the king needs ${king}.`; });
claim("t3-promotion", "Three against three", "a free pawn that the king can't catch", ({ last }) => passed(last).some((s) => { const { pawn, king } = race(last, s); return king > pawn + 1; }));

claim("t3-queen-mate", "First the queen", "checkmate, and only the last row until then", ({ last, line }) => mate(last) && line.filter((_, i) => i % 2).every((u) => u.slice(2) === "e8" || u.slice(2) === "d8"));
for (const words of ["Your king protects", "Careful"]) claim("t3-queen-mate", words, "checkmate", ({ last }) => mate(last));
claim("t3-queen-mate", "Careful", "a careless move is stalemate", ({ game }) => legal(game).some((m) => end(game.fen(), [uciOf(m)]).isStalemate()));
claim("t3-rook-mate", "The kings face each other when", "checkmate, face to face, after a waiting move", ({ last, fen, line }) => mate(last) && row(at(last, "k", "w")[0]) === row(at(last, "k", "b")[0]) && steps(at(last, "k", "w")[0], at(last, "k", "b")[0]) === 2 && legal(end(fen, line.slice(0, 3))).length === 1);
claim("t3-rook-mate", "The kings face each other. Now", "face to face, and checkmate", ({ game, last }) => facing(game) && mate(last));

// ---- Rules that no board of a lesson shows: the words, and a board where the rule decides ----
const rule = (id: string, words: string, holds: boolean) => ok(`${id}: “${words}”`, holds && lessonById(id)!.steps.some((s) => (s.kind === "talk" ? s.text : s.kind === "demo" ? s.note : s.why ?? "").includes(words)));
rule("how-pieces-move", "He may never step where he could be taken", from("8/8/8/8/8/2pK4/8/7k w - - 0 1", "d3").join() !== "" && !from("8/8/8/8/8/2pK4/8/7k w - - 0 1", "d3").includes("d2"));
rule("check", "you may not leave him in it", !from("4r2k/8/8/8/8/8/P7/4K3 w - - 0 1", "a2").length);
rule("check", "nothing can take back", !near(look("check", "Way one").last, "e7", "b"));
rule("castling", "or would cross an attacked square or land on one", from("7k/8/8/8/8/8/8/4K2R w K - 0 1", "e1").includes("g1") && ["5r1k", "6rk"].every((r) => !from(`${r}/8/8/8/8/8/8/4K2R w K - 0 1`, "e1").includes("g1")));
rule("promotion", "on the last row a pawn turns into a new piece", legal(boardOf("7k/P7/8/8/8/8/8/K7 w - - 0 1")).filter((m) => m.from === "a7").every((m) => m.promotion));
rule("t1-pins", "It can only move along that line, and take the piece that pins it", from("4k3/4r3/3P1P2/8/8/8/8/4R1K1 b - - 0 1", "e7").sort().join() === "e1,e2,e3,e4,e5,e6" && !from("4k3/4n3/8/3P1P2/8/8/8/4R1K1 b - - 0 1", "e7").length);
rule("t2-pawn-structure", "protect each other diagonally, one step ahead", near(boardOf("4k3/8/8/3P4/2P1P3/8/8/4K3 w - - 0 1"), "d5", "w") === "c4,e4" && !near(boardOf("4k3/8/8/8/3PP3/8/8/4K3 w - - 0 1"), "d4", "w"));
ok("lesson one doesn't say that the pawn takes", !/Take a pawn with every/.test(JSON.stringify(ALL_LESSONS[0].steps)));

console.log(`${ALL_LESSONS.length} lessons, ${ALL_LESSONS.flatMap((l) => l.steps).length} steps`);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ Every lesson can be solved, and says what is true");
