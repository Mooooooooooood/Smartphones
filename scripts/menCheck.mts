/**
 * The board follows every man from one position to the next, so that the same piece hops, lands and
 * is taken. Run: npm run test:men
 */
import { Chess } from "chess.js";
import { follow, place, say, type Man } from "../src/domain/chess/men.ts";

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`✗ ${name} ${detail}`);
  }
}
const at = (men: Man[], square: string) => men.find((m) => m.at === square);
/** Plays moves from a position and returns what the board saw at the last one. */
function play(fen: string | undefined, ...sans: string[]) {
  const g = fen ? new Chess(fen) : new Chess();
  let men = place(g.fen());
  let before = men;
  let seen = follow(men, g.fen());
  for (const san of sans) {
    before = men;
    g.move(san);
    seen = follow(men, g.fen());
    men = seen.men;
  }
  return { ...seen, before, fen: g.fen() };
}

const e4 = play(undefined, "e4");
check("a moved pawn is the same man", at(e4.men, "e4")?.id === at(e4.before, "e2")?.id && at(e4.men, "e4")?.moves === 1);
check("nobody is taken", e4.taken === null && e4.moved.length === 1);
check("the move is said", say(e4, e4.fen) === "White pawn from e2 to e4.", say(e4, e4.fen));

const takes = play(undefined, "e4", "d5", "exd5");
check("the taken pawn is known", takes.taken?.id === at(takes.before, "d5")?.id && takes.taken?.side === "b");
check("the taking is said", say(takes, takes.fen) === "White pawn from e4 to d5, takes a pawn.", say(takes, takes.fen));

const passing = play(undefined, "e4", "a6", "e5", "d5", "exd6");
check("en passant takes the pawn beside", passing.taken?.at === "d5" && at(passing.men, "d6")?.side === "w");

const castled = play("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "O-O-O");
check("castling moves king and rook", castled.moved.length === 2 && at(castled.men, "c1")?.kind === "k" && at(castled.men, "d1")?.id === at(castled.before, "a1")?.id);
check("castling is said", say(castled, castled.fen) === "White castles.", say(castled, castled.fen));

const crowned = play("1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1", "axb8=R+");
check("a promoted pawn stays the same man", at(crowned.men, "b8")?.id === at(crowned.before, "a7")?.id && at(crowned.men, "b8")?.kind === "r" && crowned.taken?.kind === "n");
check("promotion and check are said", say(crowned, crowned.fen) === "White pawn from a7 to b8, takes a knight, becomes a rook. Check.", say(crowned, crowned.fen));

const mate = play(undefined, "f3", "e5", "g4", "Qh4#");
check("checkmate is said", say(mate, mate.fen) === "Black queen from d8 to h4. Checkmate.", say(mate, mate.fen));

const back = follow(takes.men, play(undefined, "e4", "d5").fen);
check("taking back brings the man home", at(back.men, "e4")?.id === at(takes.men, "d5")?.id && at(back.men, "d5")?.side === "b" && back.taken === null);

const jump = follow(place(new Chess().fen()), play(undefined, "e4", "d5", "exd5", "Qxd5", "Nc3").fen);
check("a jump over several moves takes nobody", jump.taken === null && jump.men.length === 30);
check("a board without kings works", place("8/8/8/3p4/4P3/8/8/8 w - - 0 1").length === 2 && say(follow(place("8/8/8/3p4/4P3/8/8/8 w - - 0 1"), "8/8/8/3P4/8/8/8/8 b - - 0 1"), "8/8/8/3P4/8/8/8/8 b - - 0 1") === "White pawn from e4 to d5, takes a pawn.");

// Forty games of random moves, the same ones on every run.
let seed = 7;
const random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
let wrong = 0;
let moves = 0;
for (let n = 0; n < 40; n++) {
  const g = new Chess();
  let men = place(g.fen());
  while (!g.isGameOver() && g.history().length < 160) {
    const all = g.moves({ verbose: true });
    const m = all[Math.floor(random() * all.length)];
    const id = at(men, m.from)?.id;
    g.move(m);
    const seen = follow(men, g.fen());
    moves++;
    const same = g.board().flat().filter(Boolean).every((c) => at(seen.men, c!.square)?.kind === c!.type && at(seen.men, c!.square)?.side === c!.color);
    const ids = new Set(seen.men.map((x) => x.id)).size === seen.men.length;
    if (!same || !ids || at(seen.men, m.to)?.id !== id || Boolean(m.captured) !== Boolean(seen.taken) || (m.captured && seen.taken?.kind !== m.captured)) wrong++;
    men = seen.men;
  }
}
check(`${moves} random moves are followed`, wrong === 0 && moves > 3000, `${wrong} wrong of ${moves}`);

console.log(`\nMen: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
