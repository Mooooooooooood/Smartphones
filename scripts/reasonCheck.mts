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
import { answer, begin, type Stand } from "../src/domain/training/task.ts";

const other = (c: "w" | "b") => (c === "w" ? "b" : "w");
/** Would the king of this man be attacked if the man weren't there? */
function isPinned(game: Chess, square: Square): boolean {
  const man = game.get(square);
  if (!man) return false;
  const without = new Chess(game.fen(), { skipValidation: true });
  without.remove(square);
  const king = without.findPiece({ type: "k", color: man.color })[0];
  return without.attackers(king, other(man.color)).length > game.attackers(king, other(man.color)).length;
}
const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" } as const;
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

/** Characters that fit in two lines below the board on the smallest iPhone. */
const TWO_LINES = 90;

/** What is false in what was said about `uci`, or null. Knows the rules of chess and the English of the sentences, nothing else. */
export function falseClaim(fen: string, uci: string, line: string[]): string | null {
  const said = whyNot(fen, uci, line);
  if (!said || said.text.length < 20) return "no reason";
  if (said.text.length > TWO_LINES) return `too long: ${said.text}`;
  const wrong = (what: string) => `${what}: "${said.text}"`;
  const game = new Chess(fen);
  const me = game.turn();
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const text = said.text;
  if (/^A queen is worth more/.test(text)) return move.promotion && move.promotion !== "q" && uci.slice(0, 4) === line[0].slice(0, 4) ? null : wrong("no smaller man");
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
    const fled = text.match(/^The (\w+) you attack moves away to (\w\d)\./);
    if (fled) return NAMES[legal.piece] === fled[1] && legal.to === fled[2] && game.attackers(legal.from, me).includes(move.to) && !legal.captured ? null : wrong("no such flight");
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
  const idle = text.match(/^On (\w\d) your (\w+) attacks nothing\./);
  if (idle && (idle[1] !== move.to || idle[2] !== NAMES[move.piece] || game.board().flat().some((p) => p && p.color !== me && game.attackers(p.square, me).includes(move.to)))) return wrong("it attacks something");
  if (/doesn't attack the king/.test(text) && game.isCheck()) return wrong("it is check");
  const misses = text.match(/^That (\w+) move misses the chance\./);
  if (misses && misses[1] !== NAMES[move.piece]) return wrong(`a ${NAMES[move.piece]} moved`);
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
  if (pinned && ![new Chess(fen), right].some((g) => {
    const p = g.get(pinned[2] as Square);
    return p && p.color === them && NAMES[p.type] === pinned[1] && isPinned(g, pinned[2] as Square);
  })) return wrong("not pinned");
  if (/A check wins something/.test(text) && !best.san.includes("+")) return wrong("the answer is no check");
  if (/a threat with no answer/.test(text) && (best.captured || best.san.includes("+"))) return wrong("the answer is more than a threat");
  if (/One capture/.test(text) && !best.captured) return wrong("the answer is no capture");
  if (/One move is checkmate/.test(text) && !best.san.includes("#")) return wrong("not in one move");
  const count = text.match(/Checkmate in (\d) moves: start with a (check|quiet move)/);
  if (count && (Number(count[1]) !== (line.length + 1) / 2 || (count[2] === "check") !== right.isCheck())) return wrong("another way to mate");
  return null;
}

/** What is false in the praise after the last move, or null. Every sentence has to be one that this function knows how to check. */
export function falsePraise(p: Puzzle): string | null {
  const text = whyRight(p);
  const end = new Chess(p.fen);
  const me = end.turn();
  const them = other(me);
  const moves: Move[] = p.line.map((u) => end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  const before = new Chess(p.fen);
  const first = new Chess(moves[0].after);
  const from = moves[0].to;
  const wrong = (what: string) => `${what}: "${text}"`;
  const is = (g: Chess, square: string, color: "w" | "b", name: string) => { const m = g.get(square as Square); return m?.color === color && NAMES[m.type] === name; };
  const men = (g: Chess, color: "w" | "b", name: string) => g.board().flat().flatMap((m) => (m && m.color === color && NAMES[m.type] === name ? [m.square] : []));
  const neighbours = (s: string) => [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => String.fromCharCode(s.charCodeAt(0) + x) + (Number(s[1]) + y))).filter((n) => n !== s && /^[a-h][1-8]$/.test(n));

  if (/checkmate/i.test(text) !== end.isCheckmate()) return wrong("checkmate or not");
  if (text.length > TWO_LINES) return wrong(`too long (${text.length})`);
  for (const said of text.match(/[^.]+\./g) ?? []) {
    const s = said.trim();
    let m: RegExpMatchArray | null;
    if ((m = s.match(/^Checkmate with the (\w+) on (\w\d)\.$/))) { if (moves.at(-1)!.to !== m[2] || !is(end, m[2], me, m[1])) return wrong("another piece mates"); }
    else if ((m = s.match(/^Your (\w+) on (\w\d) protects it from the king\.$/))) { if (!is(end, m[2], me, m[1]) || !end.attackers(moves.at(-1)!.to, me).includes(m[2] as Square)) return wrong("no protection"); }
    else if ((m = s.match(/^The king is shut in by his own men(?: on ([\w, ]+))?\.$/))) {
      const king = end.findPiece({ type: "k", color: them })[0];
      const own = neighbours(king).filter((n) => end.get(n as Square)?.color === them).sort();
      if (own.length < 2 || (m[1] && m[1] !== own.join(", ").replace(/, ([^,]*)$/, " and $1"))) return wrong(`his own men are on ${own}`);
    } else if (/^The king's own men stand on every square around him\.$/.test(s)) { if (neighbours(end.findPiece({ type: "k", color: them })[0]).some((n) => end.get(n as Square)?.color !== them)) return wrong("there is room"); }
    else if (/^Nothing helps against two checks at once\.$/.test(s)) { if (end.attackers(end.findPiece({ type: "k", color: them })[0], me).length < 2) return wrong("one check"); }
    else if (/^Every square around the king is covered\.$/.test(s)) continue; // true of every checkmate
    else if ((m = s.match(/^The (\w+) on (\w\d) attacks (?:the ([\w, ]+)|(two|three) (\w+)s) at once\.$/))) {
      const hit = first.board().flat().filter((x) => x && x.color === them && first.attackers(x.square, me).includes(from)).map((x) => NAMES[x!.type]);
      const claimed = m[3] ? m[3].split(/, | and /) : Array(m[4] === "two" ? 2 : 3).fill(m[5]);
      if (m[2] !== from || !is(first, from, me, m[1]) || claimed.length < 2 || !claimed.every((n) => hit.includes(n)) || (m[4] && hit.filter((n) => n === m![5]).length < claimed.length)) return wrong(`it attacks ${hit}`);
    } else if ((m = s.match(/^The (\w+) stepped aside: now your (\w+) attacks the (\w+)\.$/))) {
      const opened = men(first, them, m[3]).some((t) => first.attackers(t, me).some((a) => a !== from && is(first, a, me, m![2]) && !before.attackers(t, me).includes(a)));
      if (!opened || NAMES[moves[0].piece] !== m[1]) return wrong("no line opened");
    } else if ((m = s.match(/^The (\w+) attacks the (\w+), and behind it stands a (\w+)\.$/))) {
      const lined = men(first, them, m[2]).some((front) => {
        if (!first.attackers(front, me).includes(from)) return false;
        const step = [0, 1].map((i) => Math.sign(front.charCodeAt(i) - from.charCodeAt(i)));
        for (let s = [front.charCodeAt(0) + step[0], front.charCodeAt(1) + step[1]]; /^[a-h][1-8]$/.test(String.fromCharCode(...s)); s = [s[0] + step[0], s[1] + step[1]]) {
          const man = first.get(String.fromCharCode(...s) as Square);
          if (man) return man.color === them && NAMES[man.type] === m![3];
        }
        return false;
      });
      if (!lined) return wrong("nothing behind it");
    } else if ((m = s.match(/^The (\w+) you took protected the (\w+) on (\w\d)\.$/))) { if (!is(before, from, them, m[1]) || !is(before, m[3], them, m[2]) || !before.attackers(m[3] as Square, them).includes(from)) return wrong("no protection"); }
    else if ((m = s.match(/^The (\w+) on (\w\d) was pinned: behind it stood its king\.$/))) { if (![before, first].some((g) => is(g, m![2], them, m![1]) && isPinned(g, m![2] as Square))) return wrong("not pinned"); }
    else if ((m = s.match(/^The (\w+) on (\w\d) is pinned, so it couldn't protect (\w\d)\.$/))) { if (!is(first, m[2], them, m[1]) || !isPinned(first, m[2] as Square) || m[3] !== from || !first.attackers(from, them).includes(m[2] as Square)) return wrong("not so"); }
    else if ((m = s.match(/^Nothing protected the (\w+) on (\w\d)\.$/))) { if (!is(before, m[2], them, m[1]) || m[2] !== from || first.attackers(from, them).length) return wrong("it was protected"); }
    else if ((m = s.match(/^(?:Your pawn becomes a new queen|You win an? (\w+), and your pawn becomes a queen)\.$/))) {
      if (!moves.some((x) => x.color === me && x.promotion === "q")) return wrong("no new queen");
      if (m[1] && !moves.some((x) => x.color === me && x.captured && NAMES[x.captured] === m![1])) return wrong("not taken");
    } else if (/^You win more than you give\.$/.test(s)) {
      const sum = (color: "w" | "b") => moves.reduce((n, x) => n + (x.color === color && x.captured ? WORTH[x.captured] : 0), 0);
      const back = Math.max(0, ...end.moves({ verbose: true }).map((x) => (x.captured ? WORTH[x.captured] - (end.attackers(x.to, me).length ? WORTH[x.piece] : 0) : 0)));
      if (sum(me) - sum(them) - back < 2) return wrong("no gain");
    } else if ((m = s.match(/^You win ([\w ,]+?)(?: for ([\w ,]+))?\.$/))) {
      const count = (words: string, color: "w" | "b") => words.split(/, | and /).every((w) => {
        const [n, name] = w.split(" ");
        return moves.filter((x) => x.color === color && x.captured && NAMES[x.captured] === name.replace(/s$/, "")).length + (color === them ? 1 : 0) >= (n === "a" ? 1 : n === "two" ? 2 : 3);
      });
      if (!count(m[1], me) || (m[2] && !count(m[2], them))) return wrong("not what was taken");
    } else return wrong(`unknown sentence "${s}"`);
  }
  return text ? null : "no explanation";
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
