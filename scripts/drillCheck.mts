/** Questions on a board: what counts as right, what follows, and what is said about a wrong answer. `npm run test:drills` */
import { answer, begin, way, type Stand, type Task } from "@/domain/training/task";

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
const all: Task = { ...one, all: true, no: "No." };
const half = answer(all, begin(all), "e4");
ok("all of the squares: one isn't enough", half.right && !half.done && half.stand.found.join() === "e4", half);
ok("the same square twice counts once", !answer(all, half.stand, "e4").done);
ok("the last one solves it", !!answer(all, half.stand, "d4").done);
ok("help points at one that is missing", way(all, half.stand).join() === "d4");

// ---- Answers to choose from ----
const pick: Task = { kind: "pick", ask: "", fen: "8/8/8/8/8/8/8/8 w - - 0 1", choices: [{ say: "Stalemate", no: "The king is in check." }, { say: "Checkmate" }] };
ok("the choice without a fault is right", !!answer(pick, begin(pick), "1").done && !answer(pick, begin(pick), "0").right && answer(pick, begin(pick), "0").why === "The king is in check.");

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ Every question answers as it should");
