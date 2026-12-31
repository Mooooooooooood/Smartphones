/**
 * Bot checks. Run with:  npm run test:bot
 *
 * Plays the six opponents of the game itself. The dice are seeded and the clock stands still, so the
 * engine is limited by its node budget alone: the same games on every run and on every machine.
 */
import { createHash } from "node:crypto";
import { Chess } from "chess.js";
import { chooseOpponentMove } from "../src/domain/chess/bot.ts";
import { OPPONENTS, remark } from "../src/content/opponents.ts";
import { resolveSide } from "../src/domain/chess/side.ts";
import { buildReplay, describe, moveInWords } from "../src/domain/chess/replay.ts";
import { SAMPLE_GAME } from "./sampleGame.mts";

let pass = 0;
let fail = 0;
function ok(desc: string, cond: boolean) {
  if (cond) pass++;
  else {
    fail++;
    console.error("✗ " + desc);
  }
}

Date.now = () => 0;
/** Mulberry32: a tiny seeded random generator. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const material = (g: Chess, color: "w" | "b") =>
  g.board().flat().reduce((sum, p) => sum + (p ? (p.color === color ? 1 : -1) * VALUE[p.type] : 0), 0);

// Every opponent plays one game as White and one as Black against random moves. The two deepest start
// from a rook endgame: on a full board each of their moves takes seconds, and the code is the same.
const ENDGAME = "r4rk1/pp3ppp/8/8/8/8/PP3PPP/R4RK1 w - - 0 1";
const played = createHash("sha256");
for (const [n, opp] of OPPONENTS.entries()) {
  for (const color of ["w", "b"] as const) {
    const rng = dice(n * 2 + (color === "w" ? 1 : 2));
    const game = new Chess(opp.depth > 2 ? ENDGAME : undefined);
    let legal = true;
    while (!game.isGameOver() && game.history().length < 100) {
      const moves = game.moves({ verbose: true });
      if (game.turn() !== color) {
        game.move(moves[Math.floor(rng() * moves.length)]);
        continue;
      }
      const mv = chooseOpponentMove(game.fen(), opp, rng);
      legal = Boolean(mv && moves.some((m) => m.from === mv.from && m.to === mv.to && m.promotion === mv.promotion));
      if (!legal) break;
      game.move(mv!);
    }
    played.update(game.pgn());
    const side = color === "w" ? "White" : "Black";
    ok(`${opp.id}: only legal moves as ${side}`, legal);
    // From 600 up, a bot must punish random play: mate it or be at least a rook ahead.
    if (opp.rating >= 600) ok(`${opp.id}: beats random moves as ${side}`, (game.isCheckmate() && game.turn() !== color) || material(game, color) >= 5);
  }
}

console.log(`fingerprint of the 12 games: ${played.digest("hex").slice(0, 12)}`);

// Strength grows with the opponent: how often does each take a piece that hangs?
{
  const HANGING = [
    "4k3/pp6/8/3q4/8/4N3/PP6/4K3 w - - 0 1", // Nxd5
    "4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", // exd5
    "r3k3/8/8/8/8/8/6PP/R3K2B w - - 0 1", // Rxa8+ or Bxa8
    "4k3/4r3/8/6B1/8/8/PP6/4K3 w - - 0 1", // Bxe7
  ];
  const takes = OPPONENTS.map((opp) => {
    const rng = dice(7);
    let n = 0;
    for (let i = 0; i < 80; i++) {
      const fen = HANGING[i % HANGING.length];
      const mv = chooseOpponentMove(fen, { depth: Math.min(opp.depth, 2), skill: opp.skill }, rng)!;
      if (new Chess(fen).move(mv).captured) n++;
    }
    return n;
  });
  console.log(`hanging piece taken, out of 80: ${OPPONENTS.map((o, i) => `${o.id} ${takes[i]}`).join(", ")}`);
  ok("each opponent takes a hanging piece at least as often as the one below", takes.every((n, i) => i === 0 || n >= takes[i - 1]));
  ok("the weakest often misses it, the strongest never does", takes[0] < 60 && takes.at(-1) === 80);
}

// A rival who says they love a piece really moves it more often than somebody of the same strength.
const sample = new Chess();
sample.loadPgn(SAMPLE_GAME);
for (const opp of OPPONENTS.filter((o) => o.loves)) {
  const moves = (who: typeof opp) => {
    const rng = dice(5), game = new Chess();
    let n = 0;
    for (const san of sample.history()) {
      for (let i = 0; i < 2; i++) if (game.get(chooseOpponentMove(game.fen(), { ...who, depth: Math.min(who.depth, 2) }, rng)!.from)!.type === opp.loves) n++;
      game.move(san);
    }
    return n;
  };
  const [loving, plain] = [moves(opp), moves({ ...opp, loves: undefined })];
  console.log(`${opp.id} moves the ${opp.loves} ${loving} times, somebody of the same strength ${plain}, out of ${2 * sample.history().length}`);
  ok(`${opp.id}: loves to move the ${opp.loves}`, loving >= plain * 1.3);
}
ok("the rook, the knight and the bishop have somebody who loves them", OPPONENTS.map((o) => o.loves ?? "").join("") === "rnb");

// The same dice give the same game.
{
  const play = () => { const rng = dice(42); const g = new Chess(); for (let i = 0; i < 24; i++) g.move(chooseOpponentMove(g.fen(), OPPONENTS[i % 3], rng)!); return g.pgn(); };
  ok("the same dice give the same game", play() === play());
}

{
  // The strongest bot (skill 1) plays the engine's best — grabs a free queen.
  const grab = chooseOpponentMove("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", { depth: 2, skill: 1 });
  ok("a max-skill bot grabs the hanging queen (exd5)", Boolean(grab && grab.from === "e4" && grab.to === "d5"));
  // No move once the game is over.
  const over = new Chess("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1");
  over.move({ from: "a1", to: "a8" });
  for (const opp of OPPONENTS) ok(`${opp.id}: no move when the game is over`, chooseOpponentMove(over.fen(), opp) === null);
  const attacked = new Chess("6k1/5ppp/8/3q4/8/2N5/1P3PPP/6K1 b - - 0 1"); // the knight attacks the queen
  attacked.move(chooseOpponentMove(attacked.fen(), { depth: 2, skill: 1 })!);
  ok("a max-skill bot saves its attacked queen", !attacked.moves({ verbose: true }).some((m) => m.captured === "q"));
}

// Side selection (color choice).
ok("resolveSide white", resolveSide("w") === "w");
ok("resolveSide black", resolveSide("b") === "b");
ok("resolveSide random → white (rng<0.5)", resolveSide("random", () => 0.2) === "w");
ok("resolveSide random → black (rng>=0.5)", resolveSide("random", () => 0.8) === "b");

// ---- Match replay reconstruction ----
{
  // Build a short game and replay it from its SAN list.
  const g = new Chess();
  const sans = ["e4", "e5", "Nf3", "Nc6", "Bb5"];
  for (const s of sans) g.move(s);
  const finalFen = g.fen();

  const frames = buildReplay({ sans });
  ok("replay frames = moves + 1", frames !== null && frames.length === sans.length + 1);
  ok("replay frame 0 is the start position", frames !== null && frames[0].fen === new Chess().fen());
  ok("replay last frame matches final position", frames !== null && frames[frames.length - 1].fen === finalFen);

  // Every frame is a legal/loadable position.
  let allLoad = true;
  for (const f of frames ?? []) {
    try {
      new Chess(f.fen);
    } catch {
      allLoad = false;
    }
  }
  ok("every replay frame is a valid position", allLoad);

  // PGN fallback yields the same number of frames.
  const fromPgn = buildReplay({ pgn: g.pgn() });
  ok("replay from PGN works", fromPgn !== null && fromPgn.length === sans.length + 1);

  // Each move in one sentence, told from the player's side.
  const told = (sans: string[], player: "w" | "b") => buildReplay({ sans })!.slice(1).map((f) => describe(f, f.color === player, "Pip"));
  const tactical = ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6", "O-O"];
  ok("a quiet move", told(tactical, "w")[2] === "Your knight goes to f3.");
  ok("my capture", told(tactical, "w")[6] === "Your bishop takes a knight on c6.");
  ok("the rival's capture", told(tactical, "w")[7] === "Pip's pawn takes your bishop on c6.");
  ok("castling, mine and the rival's", told(tactical, "w")[8] === "You castle." && told(tactical, "b")[8] === "Pip castles.");
  ok("checkmate", told(["f3", "e5", "g4", "Qh4#"], "w")[3] === "Pip's queen goes to h4. Checkmate.");
  ok("check", told(["e4", "d5", "Bb5+"], "w")[2] === "Your bishop goes to b5. Check.");
  ok("a new queen", told(["a4", "b5", "axb5", "a6", "bxa6", "Nc6", "a7", "Rb8", "axb8=Q"], "w")[8] === "Your pawn takes a rook on b8 and becomes a queen.");
  ok("a move that could have been played, in words", [["e2e4", "pawn to e4"], ["g1f3", "knight to f3"]].every(([uci, words]) => moveInWords(new Chess().fen(), uci) === words));
  ok("a capture that could have been played", moveInWords("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", "e4d5") === "pawn takes d5");
  ok("castling and promotion that could have been played", moveInWords("4k3/P7/8/8/8/8/8/4K2R w K - 0 1", "e1g1") === "castling" && moveInWords("4k3/P7/8/8/8/8/8/4K2R w K - 0 1", "a7a8q") === "pawn to a8, a new queen");
}

// Rivals answer what happens on the board, each in their own words and with a face that fits.
{
  const after = (rival: (typeof OPPONENTS)[number], player: "w" | "b", ...sans: string[]) => {
    const game = new Chess();
    for (const san of sans) game.move(san);
    return remark(rival, game.history({ verbose: true }) as unknown as Parameters<typeof remark>[1], player);
  };
  const reacts = OPPONENTS.every((rival) => {
    const { says } = rival;
    const cases: [ReturnType<typeof remark>, string, string][] = [
      [after(rival, "w"), says.hello, "idle"],
      [after(rival, "w", "e4", "d5", "exd5"), says.lost, "sad"],
      [after(rival, "b", "e4", "d5", "exd5"), says.took, "happy"],
      [after(rival, "w", "e4", "f6", "Qh5+"), says.checked, "shock"],
      [after(rival, "b", "e4", "f6", "Qh5+"), says.check, "smug"],
      [after(rival, "w", "e4", "e5", "Nf3", "Nc6", "Bb5", "a6"), says.quiet[0], "idle"],
    ];
    return cases.every(([seen, line, mood]) => seen.line === line && seen.mood === mood);
  });
  ok("every rival greets, and answers a capture and a check on either side", reacts);
  const lines = OPPONENTS.flatMap(({ says: { quiet, ...rest } }) => [...Object.values(rest), ...quiet]);
  ok(`${lines.length} lines, no two the same, none longer than 90 characters, nobody shouts`, new Set(lines).size === lines.length && lines.every((l) => l.length <= 90 && !l.includes("!")));
}

// Old/empty matches are handled safely (no crash, returns null).
ok("empty input → null", buildReplay({}) === null);
ok("empty sans → null", buildReplay({ sans: [] }) === null);
ok("bad pgn → null", buildReplay({ pgn: "not a real pgn @@@" }) === null);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All bot checks passed");
