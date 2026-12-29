/**
 * The reasons the app gives for right and wrong moves (src/domain/puzzles/explain.ts): every legal wrong move gets one,
 * and what it says is true. The claim is replayed on the board here, without the code that made it.
 *
 * Run: npm run test:reasons               all hand-made puzzles and lessons, and every 25th imported puzzle
 *      npm run test:reasons -- --every 1  every puzzle (about ten minutes)
 */
import { Chess, type Move, type Square } from "chess.js";
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { whyNot, whyRight } from "../src/domain/puzzles/explain.ts";
import { HANDMADE, loadPuzzles, type Puzzle } from "../src/content/puzzles/index.ts";
import { ALL_LESSONS } from "../src/content/academy/index.ts";

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" } as const;
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

/** What is false in what was said about `uci`, or null. Knows the rules of chess and the English of the sentences, nothing else. */
export function falseClaim(fen: string, uci: string, line: string[]): string | null {
  const said = whyNot(fen, uci, line);
  if (!said || said.text.length < 20) return "no reason";
  if (said.text.split(/\s+/).length > 24) return `too long: ${said.text}`;
  const wrong = (what: string) => `${what}: "${said.text}"`;
  const game = new Chess(fen);
  const me = game.turn();
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const text = said.text;
  if (/stalemate/.test(text)) return game.isStalemate() ? null : wrong("not stalemate");
  if (/neither side/.test(text)) return game.isInsufficientMaterial() ? null : wrong("somebody can still win");

  if (said.reply) {
    const legal = game.moves({ verbose: true }).find((m) => m.lan === said.reply);
    if (!legal) return wrong(`the answer ${said.reply} isn't legal`);
    if (/answers with checkmate/.test(text)) {
      game.move(legal);
      return game.isCheckmate() && text.includes(`${NAMES[legal.piece]} to ${legal.to}`) ? null : wrong("no mate");
    }
    if (/becomes a queen/.test(text)) return legal.promotion === "q" ? null : wrong("no new queen");
    if (/slips away to/.test(text)) return legal.piece === "k" && !legal.captured && move.san.includes("+") && text.includes(legal.to) ? null : wrong("no such escape");
    if (/steps in between/.test(text)) return legal.piece !== "k" && !legal.captured && move.san.includes("+") && text.includes(NAMES[legal.piece]) ? null : wrong("nothing steps in between");
    // Everything else with an answer says that a piece is taken.
    if (!legal.captured) return wrong("nothing is taken");
    if (!text.includes(`${NAMES[legal.piece]} takes`)) return wrong(`it is the ${NAMES[legal.piece]} that takes`);
    if (!text.includes(`your ${NAMES[legal.captured]}`) && !text.includes(`Your ${NAMES[legal.captured]}`)) return wrong(`a ${NAMES[legal.captured]} is taken`);
    if (/^Check, but/.test(text)) return legal.to === move.to ? null : wrong("another piece is taken");
    // A real loss: at least two points less than before, even if I take back at once.
    game.move(legal);
    const back = game.moves({ verbose: true }).some((m) => m.to === legal.to && m.captured);
    const loss = WORTH[legal.captured] - (back ? WORTH[legal.promotion ?? legal.piece] : 0) - (move.captured ? WORTH[move.captured] : 0);
    return loss >= 2 ? null : wrong(`only ${loss} points lost`);
  }

  // Nothing punishes the move, so the text says what it missed.
  if (/doesn't attack the king/.test(text) && game.isCheck()) return wrong("it is check");
  if (/^That wins a/.test(text)) {
    if (!move.captured) return wrong("nothing was won");
    if (!text.includes(NAMES[move.captured])) return wrong(`it took a ${NAMES[move.captured]}`);
  }
  if (/even trade/.test(text)) {
    const back = game.moves({ verbose: true }).some((m) => m.to === move.to && m.captured);
    if (!move.captured || !back) return wrong("no trade");
  }
  if (/check/.test(text.split(/[.:]/)[0]) && /^(That|A) check/.test(text) && !game.isCheck()) return wrong("no check");

  // What the right move does.
  const right = new Chess(fen);
  const best = right.move({ from: line[0].slice(0, 2), to: line[0].slice(2, 4), promotion: line[0][4] });
  const them = me === "w" ? "b" : "w";
  const end = new Chess(fen);
  for (const u of line) end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  if (/checkmate/i.test(text) && !end.isCheckmate()) return wrong("there is no checkmate");
  if (/left a (\w+) undefended/.test(text)) {
    const free = best.captured && !right.moves({ verbose: true }).some((m) => m.to === best.to && m.captured);
    if (!free || !text.includes(NAMES[best.captured!])) return wrong("not free");
  }
  if (/attacks two pieces at once/.test(text)) {
    const hit = right.board().flat().filter((p) => p && p.color === them && right.attackers(p.square, me).includes(best.to));
    if (hit.length < 2) return wrong("it attacks fewer than two");
  }
  if (/become a queen/.test(text) && !line.some((u, i) => i % 2 === 0 && u[4] === "q")) return wrong("no pawn becomes a queen");
  const pinned = text.match(/(\w+) on (\w\d) is pinned/);
  if (pinned) {
    const piece = [new Chess(fen), right].some((g) => {
      const p = g.get(pinned[2] as Square);
      if (!p || p.color !== them || NAMES[p.type] !== pinned[1]) return false;
      const without = new Chess(g.fen());
      without.remove(pinned[2] as Square);
      const king = without.findPiece({ type: "k", color: them })[0];
      return without.attackers(king, me).length > g.attackers(king, me).length;
    });
    if (!piece) return wrong("not pinned");
  }
  return null;
}

/** What is false in the praise after the last move, or null. */
export function falsePraise(p: Puzzle): string | null {
  const text = whyRight(p);
  const end = new Chess(p.fen);
  const moves: Move[] = p.line.map((u) => end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  if (text.length < 20) return "no explanation";
  if (/checkmate/.test(text) !== end.isCheckmate()) return `checkmate? "${text}"`;
  if (end.isCheckmate()) return null;
  const me = moves[0].color;
  const taken = moves.filter((m) => m.color === me && m.captured).map((m) => NAMES[m.captured!]);
  const won = text.match(/You win (?:a |an )?([\w ,]+?)(?: for .*)?\.$/)?.[1];
  if (won && !won.split(/, | and a |, a /).every((n) => (taken as string[]).includes(n.replace(/^a /, "")) || n === "queen" && moves.some((m) => m.promotion))) return `not won: "${text}"`;
  return won || /new queen/.test(text) ? null : `nothing won? "${text}"`;
}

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
  const all = (await loadPuzzles()).filter((p) => !HANDMADE.includes(p)).filter((_, i) => i % every === 0);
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
  says("a check the king can leave", backRank, "a1a8", ["a1a7"], /^Check, but the king slips away to h7/, "g8h7");
  says("no check when mate was there", "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", "a1a7", ["a1a8"], /doesn't attack the king/);
  says("the moved piece is lost", "6k1/5ppp/3p4/8/8/8/8/R5K1 w - - 0 1", "a1a5", ["a1a8"], /doesn't attack the king/);
  says("a rook that walks into a pawn", "6k1/5ppp/3p4/8/8/8/8/4R1K1 w - - 0 1", "e1e5", ["e1e8"], /^Your rook isn't safe on e5: Black's pawn takes it/, "d6e5");
  says("another piece is left to be taken", "4r1k1/5ppp/8/8/8/5N2/5PPP/3QR1K1 w - - 0 1", "d1d2", [], /^Black's rook takes your rook on e1/, "e8e1");
  says("the opponent mates", "6k1/5ppp/8/8/8/8/r4PPP/1R4K1 w - - 0 1", "b1b5", [], /^Black answers with checkmate: rook to a1/, "a2a1");
  says("stalemate", "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "g1g6", ["g1g7"], /stalemate/);
  says("a fork was there", "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", "e1d2", ["b5c7", "e8d7", "c7a8"], /attacks two pieces at once/);
  says("a free piece was there", "4k3/8/8/3b4/8/4N3/8/4K3 w - - 0 1", "e1d2", ["e3d5"], /left a bishop undefended/);
  ok("a move without a fault or a goal gets no reason", whyNot("4k3/8/8/8/8/4N3/8/4K3 w - - 0 1", "e1d2", []) === null);

  // ---- Lessons: every wrong move on a "make the move" board ----
  let lessonMoves = 0;
  for (const lesson of ALL_LESSONS) {
    for (const step of lesson.steps) {
      if (step.type !== "make-move") continue;
      const right = [step.correctUci].flat();
      for (const m of played(step.fen)) {
        if (right.includes(m.lan) || (m.promotion && m.promotion !== "q")) continue;
        lessonMoves++;
        const said = whyNot(step.fen, m.lan, []);
        if (said) ok(`${lesson.id} ${m.san}: true`, !falseClaim(step.fen, m.lan, []), said.text);
        else ok(`${lesson.id} ${m.san}: the step says what to do instead`, step.failureText.length >= 20, step.failureText);
      }
    }
  }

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
