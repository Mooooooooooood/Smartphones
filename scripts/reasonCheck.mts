/**
 * The reasons the app gives for right and wrong moves (src/domain/puzzles/explain.ts): every legal wrong move gets one,
 * and what it says is true (scripts/claims.mts).
 *
 * Run: npm run test:reasons               all hand-made puzzles and lessons, and every 25th imported puzzle
 *      npm run test:reasons -- --every 1  every puzzle (about ten minutes)
 */
import { Chess } from "chess.js";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { chooseOpponentMove } from "../src/domain/chess/bot.ts";
import { does, warning, whyNot } from "../src/domain/puzzles/explain.ts";
import { HANDMADE, loadPuzzles, type Puzzle } from "../src/content/puzzles/index.ts";
import { ALL_LESSONS } from "../src/content/academy/index.ts";
import { answer, begin, type Stand } from "../src/domain/training/task.ts";
import { falseClaim, falseFact, falsePraise, TWO_LINES } from "./claims.mts";

const played = (fen: string) => new Chess(fen).moves({ verbose: true });

/** Checks a list of puzzles. Returns the number of wrong moves looked at and the faults. */
function checkPuzzles(list: Puzzle[]) {
  let moves = 0;
  const faults: string[] = [];
  const kinds: Record<string, number> = {};
  for (const p of list) {
    const praise = falsePraise(p);
    if (praise) faults.push(`${p.id}: ${praise}`);
    const game = new Chess(p.fen);
    p.line.forEach((uci, i) => {
      if (i % 2 === 0) {
        const fen = game.fen();
        for (const m of played(fen)) {
          if (m.lan === uci || m.san.includes("#") || (m.promotion && m.promotion !== "q")) continue;
          moves++;
          const fault = falseClaim(fen, m.lan, p.line.slice(i));
          if (fault) faults.push(`${p.id} ${m.san}: ${fault}`);
          else {
            const said = whyNot(fen, m.lan, p.line.slice(i))!;
            const kind = said.text.replace(/[a-h][1-8]/g, "#").replace(/\b(pawn|knight|bishop|rook|queen|king)\b/g, "piece").replace(/White|Black/g, "They");
            kinds[kind] = (kinds[kind] ?? 0) + 1;
          }
        }
      }
      game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    });
  }
  return { moves, faults, kinds };
}

if (process.send) {
  // A helper process with its share of the puzzles.
  const [share, shares, every] = process.argv.slice(2).map(Number);
  const { puzzles, daily } = await loadPuzzles();
  const all = [...puzzles, ...daily].filter((p) => !HANDMADE.includes(p) && !/^b\d\d-/.test(p.id)).filter((_, i) => i % every === 0);
  process.send(checkPuzzles(all.filter((_, i) => i % shares === share)));
  process.disconnect();
} else {
  let pass = 0;
  let fail = 0;
  const ok = (name: string, cond: boolean, got?: unknown) => {
    if (cond) pass++;
    else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`); }
  };
  const says = (name: string, fen: string, uci: string, line: string[], want: RegExp, reply?: string) => {
    const said = whyNot(fen, uci, line);
    ok(name, !!said && want.test(said.text) && said.reply === reply, said);
  };

  // ---- One case for each kind of reason ----
  const backRank = "6k1/5pp1/7p/8/8/8/5PPP/R5K1 w - - 0 1";
  says("a check the king can leave", backRank, "a1a8", ["a1a7"], /^Check, but the king slips away to h7\. /, "g8h7");
  says("no check when mate was there", "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", "a1a7", ["a1a8"], /doesn't attack the king/);
  says("the moved piece is lost", "6k1/5ppp/3p4/8/8/8/8/R5K1 w - - 0 1", "a1a5", ["a1a8"], /doesn't attack the king/);
  says("a rook that walks into a pawn", "6k1/5ppp/3p4/8/8/8/8/4R1K1 w - - 0 1", "e1e5", ["e1e8"], /^Your rook isn't safe on e5: Black's pawn takes it/, "d6e5");
  says("another piece is left to be taken", "4r1k1/5pp1/7p/8/8/7P/5PP1/3QR1K1 w - - 0 1", "d1b3", [], /^Black's rook takes your rook on e1/, "e8e1");
  ok("nothing is lost if taking walks into checkmate", whyNot("5rk1/5npp/6N1/7Q/8/8/6P1/K6R w - - 0 1", "a1b1", []) === null);
  says("the opponent mates", "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2", "g2g4", [], /^Black answers with checkmate: queen to h4/, "d8h4");
  says("an attacked piece moves away", "r3k3/pp3ppp/8/8/8/1N6/PP3PPP/4K3 w - - 0 1", "b3c5", ["b3d4", "a7a6", "d4c6"], /./);
  says("a move that attacks nothing", "4k3/8/8/3b4/8/4N3/8/4K3 w - - 0 1", "e3d1", ["e3d5"], /^On d1 your knight attacks nothing\. Black left a bishop undefended\./);
  says("stalemate", "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "g1g6", ["g1g7"], /stalemate/);
  says("a fork was there", "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", "e1d2", ["b5c7", "e8d7", "c7a8"], /attacks two pieces at once/);
  says("a free piece was there", "4k3/8/8/3b4/8/4N3/8/4K3 w - - 0 1", "e1d2", ["e3d5"], /left a bishop undefended/);
  says("a rook instead of a queen", "8/P1k2ppp/8/8/8/8/5PPP/6K1 w - - 0 1", "a7a8r", ["a7a8q"], /^A queen is worth more than a rook/);
  ok("a move without a fault or a goal gets no reason", whyNot("4k3/8/8/8/8/4N3/8/4K3 w - - 0 1", "e1d2", []) === null);

  // ---- What a better move does, for Game Review ----
  for (const [fen, uci, want] of [
    ["4k3/8/8/8/8/5r2/8/4KB2 w - - 0 1", "f1g2", "It attacks the rook on f3."],
    ["4k3/8/8/8/8/5r2/8/4KB2 w - - 0 1", "f1b5", "It gives check."],
    ["4k3/8/8/8/4b3/3P4/8/4K1NR b - - 0 1", "e4g6", "On g6 nothing attacks it."],
    ["4k3/8/8/8/7q/8/6P1/4K3 w - - 0 1", "g2g3", "It attacks the queen on h4."], // pinned, but it can take along the line
    ["4k3/8/5n2/3bp3/3P4/8/8/4K3 w - - 0 1", "d4e5", "It attacks the knight on f6."],
    ["4k3/4r3/8/8/4P3/8/8/2B1K3 w - - 0 1", "c1d2", ""],
    ["4k3/4r3/8/8/4P3/8/8/2N1K3 w - - 0 1", "c1d3", ""],
    ["4k3/4r3/8/8/4P3/8/8/K2N4 w - - 0 1", "d1c3", "It protects the pawn on e4."],
    ["r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1g1", "The king goes to safety."],
  ]) ok(`${uci}: ${want || "nothing to say"}`, does(fen, uci) === want, does(fen, uci));

  // ---- Lessons: every wrong move at every point of a line ----
  let lessonMoves = 0;
  for (const lesson of ALL_LESSONS) {
    for (const step of lesson.steps) {
      if (step.kind !== "move") continue;
      for (let stand: Stand | undefined = begin(step); stand; stand = answer(step, stand, stand.rest[0]).then) {
        for (const m of played(stand.fen)) {
          const { right, why } = answer(step, stand, m.lan);
          if (right || (m.promotion && m.promotion !== "q")) continue;
          lessonMoves++;
          const line = step.no ? [] : stand.rest;
          if (whyNot(stand.fen, m.lan, line)?.text === why) ok(`${lesson.id} ${m.san}: true`, !falseClaim(stand.fen, m.lan, line), falseClaim(stand.fen, m.lan, line));
          else ok(`${lesson.id} ${m.san}: the step says what to do instead`, (why ?? "").length >= 20 && why!.length <= TWO_LINES, why);
        }
      }
    }
  }

  // ---- The coach in a match: speaks when a move costs something that another move keeps ----
  const coach = (what: string, fen: string, uci: string, text: RegExp | null) => {
    const said = warning(fen, uci);
    ok(`coach, ${what}`, text ? text.test(said?.text ?? "") : !said, said?.text ?? "nothing");
  };
  coach("a queen in front of a bishop", "rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3", "d1g4", /^Your queen isn't safe on g4: Black's bishop takes it/);
  coach("a quiet move", "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", "g1f3", null);
  coach("checkmate allowed", "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2", "g2g4", /^Black answers with checkmate/);
  coach("a rook that no move can save", "4k3/8/8/8/8/8/2n5/R3K3 w - - 0 1", "e1d2", null);
  coach("two men attacked, and the bigger one is left", "4k3/8/8/8/3Q4/8/2n5/4R2K w - - 0 1", "e1f1", /^Black's knight takes your queen on d4/);
  coach("stalemate with a queen more", "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "g1g6", /stalemate/);
  coach("stalemate saves the one who is behind", "7k/4K2p/p6P/p7/P7/8/8/8 w - - 0 1", "e7f7", null);

  // Whatever it says in a real match is true: every move in positions from games between two weak rivals.
  let seed = 7;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  let warned = 0;
  let looked = 0;
  let facts = 0;
  for (let n = 0; n < 6; n++) {
    const game = new Chess();
    while (!game.isGameOver() && game.history().length < 80) {
      if (game.history().length % 7 === n) for (const m of played(game.fen())) {
        looked++;
        const fact = falseFact(game.fen(), m.lan);
        if (fact) ok(`fact about ${m.san} in ${game.fen()}`, false, fact);
        facts += does(game.fen(), m.lan) ? 1 : 0;
        const said = warning(game.fen(), m.lan);
        if (!said) continue;
        warned++;
        const fault = falseClaim(game.fen(), m.lan, []);
        if (fault) ok(`coach on ${m.san} in ${game.fen()}`, false, fault);
      }
      const m = chooseOpponentMove(game.fen(), { depth: 1, skill: 0.25 }, random)!;
      game.move(m);
    }
  }
  ok(`the coach was asked about ${looked} moves and spoke about ${warned}`, warned > 100 && warned < looked / 2);
  ok(`facts were told about ${facts} of them`, facts > 100);

  // ---- Puzzles ----
  const every = Number(process.argv[process.argv.indexOf("--every") + 1]) || 25;
  const helpers = availableParallelism();
  const parts = await Promise.all([...Array(helpers).keys()].map((i) => new Promise<ReturnType<typeof checkPuzzles>>((resolve, reject) => {
    const helper = fork(process.argv[1], [String(i), String(helpers), String(every)], { execArgv: process.execArgv });
    helper.once("message", (m) => resolve(m as ReturnType<typeof checkPuzzles>));
    helper.once("exit", (code) => { if (code) reject(new Error(`helper ended with ${code}`)); });
  })));
  const all = [checkPuzzles(HANDMADE), ...parts];
  const faults = all.flatMap((p) => p.faults);
  const moves = all.reduce((n, p) => n + p.moves, 0);
  for (const f of faults.slice(0, 40)) console.error("✗", f);
  ok("every reason and every explanation is true", faults.length === 0, `${faults.length} faults`);
  ok("wrong moves were looked at", moves > 1000, moves);

  const kinds: Record<string, number> = {};
  for (const p of all) for (const [k, n] of Object.entries(p.kinds)) kinds[k] = (kinds[k] ?? 0) + n;
  console.log(`${moves.toLocaleString("en")} wrong moves in puzzles, ${lessonMoves} in lessons, ${faults.length} faults`);
  console.log(`${Object.keys(kinds).length} different sentences, the most frequent:`);
  for (const [k, n] of Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`${String(Math.round((n / moves) * 100)).padStart(4)} %  ${k}`);
  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail > 0) process.exit(1);
  console.log("✓ Every wrong move gets a true reason");
}
