/**
 * Match and engine-client checks. Run with:  npm run test:match
 *
 * Drives the real game store with a deliberately slow stand-in for the engine's worker, because the
 * bugs live in the gap between asking and answering: an answer that arrives after the player has
 * left, resigned or moved on must never touch the board.
 */
import { Chess } from "chess.js";
import { snapshot } from "../src/domain/chess/engine.ts";
import { ENGINE_TASKS, type EngineRequest } from "../src/domain/chess/engineTasks.ts";
import { buildReplay, frameUci } from "../src/domain/chess/replay.ts";

let pass = 0;
let fail = 0;
function ok(desc: string, cond: boolean) {
  if (cond) pass++;
  else {
    fail++;
    console.error("✗ " + desc);
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (cond: () => boolean) => { for (let i = 0; i < 400 && !cond(); i++) await wait(10); return cond(); };

const kept = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
Math.random = () => 0; // shortest hesitation (420 ms), same bot moves every run
const real = globalThis.setInterval;
globalThis.setInterval = ((f: () => void, ms: number) => real(f, ms / 8)) as typeof setInterval; // the engine's patience, 8 times faster
const SLOWER = 480; // the engine answers after the hesitation
const FASTER = 0; // and before it, as the weak bots do
let think = SLOWER;
let started = 0;
let running = 0;
let broken: false | "reports an error" | "never answers" | "can't be made" = false;
class SlowWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  #alive = true;
  #broken = broken;
  constructor() {
    started++;
    if (broken === "can't be made") throw new Error("no workers here");
    running++;
    if (broken === "reports an error") setTimeout(() => this.onerror?.(), 5);
  }
  postMessage({ id, task, args }: EngineRequest) {
    if (this.#broken) return;
    setTimeout(async () => {
      const progress = (done: number, total: number) => { if (this.#alive) this.onmessage?.({ data: { id, progress: [done, total] } }); };
      const result = await (ENGINE_TASKS[task] as (...a: unknown[]) => unknown)(...args, progress);
      if (this.#alive) this.onmessage?.({ data: { id, result } });
    }, think);
  }
  terminate() {
    if (this.#alive) running--;
    this.#alive = false;
  }
}
(globalThis as { Worker?: unknown }).Worker = SlowWorker;

const { createEngine } = await import("../src/domain/chess/engineClient.ts");
const { useGameStore } = await import("../src/state/gameStore.ts");
const { coach } = await import("../src/lib/choices.ts");
const store = useGameStore.getState;
const plies = () => store().snap.history.length;

for (const [who, ms] of [["slow engine", SLOWER], ["quick engine", FASTER]] as const) {
  think = ms;
  // A normal exchange: the bot answers once, and only after its engine did.
  store().startMatch("pip", "w");
  store().move("e2", "e4");
  ok(`${who}: the bot is thinking right after my move`, store().botThinking && plies() === 1);
  ok(`${who}: the bot has answered`, await until(() => !store().botThinking && plies() === 2 && store().snap.turn === "w"));

  // Leaving while it thinks.
  store().move("d2", "d4");
  store().exitMatch();
  await wait(SLOWER + 200);
  ok(`${who}: a match I left gets no late move`, plies() === 3 && store().mode === "idle" && !store().botThinking);
  ok(`${who}: leaving a match frees its thread`, running === 0);

  // Straight into a new match while the old answer is on its way.
  store().startMatch("pip", "w");
  store().move("e2", "e4");
  store().exitMatch();
  store().startMatch("bramble", "w");
  await wait(SLOWER + 200);
  ok(`${who}: a new match starts on a clean board`, plies() === 0 && store().mode === "bot" && !store().botThinking);

  // Resigning while it thinks.
  store().move("e2", "e4");
  store().resignMatch();
  await wait(SLOWER + 200);
  ok(`${who}: a resigned match stays as it was`, plies() === 1 && store().result?.outcome === "loss" && !store().botThinking);

  // Playing Black: the bot opens.
  store().startMatch("pip", "b");
  ok(`${who}: the bot opens when I play Black`, await until(() => plies() === 1 && store().snap.turn === "b"));
  store().exitMatch();
}
think = SLOWER;

// Hints: shown when nothing changed, dropped when I moved meanwhile.
store().startMatch("pip", "w");
store().requestHint();
ok("a hint is being worked out", store().hintThinking);
ok("the hint arrives", await until(() => Boolean(store().hint) && !store().hintThinking));
store().requestHint();
ok("asking again hides it", store().hint === null);
store().requestHint();
store().move("e2", "e4");
ok("a hint for an old position is never shown", await until(() => plies() === 2) && store().hint === null && !store().hintThinking);

// The coach: against the weaker rivals a move that gives something away waits for the player's word.
{
  think = FASTER;
  const at = (rival: string, fen: string) => {
    store().startMatch(rival, "w");
    const game = new Chess(fen);
    useGameStore.setState({ game: game as never, snap: snapshot(game as never) });
  };
  const HANGS = "rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3"; // the queen on g4 meets a bishop
  const MATE = "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1";
  const answered = () => until(() => plies() === 2 && !store().botThinking);

  at("pip", HANGS);
  store().move("d1", "g4");
  ok("the coach speaks up", await until(() => Boolean(store().warning)) && /queen isn't safe on g4/.test(store().warning!.text));
  await wait(900);
  ok("and the rival waits", plies() === 1 && !store().botThinking && !store().move("a2", "a3"));
  store().undo();
  ok("the move goes back", store().snap.fen === HANGS && !store().warning && store().helped === 1);
  store().move("d1", "g4");
  ok("the same move again is meant", await answered() && !store().warning);
  store().undo();
  ok("on my turn the rival's answer goes back, too", store().snap.fen === HANGS && store().helped === 2);
  store().move("d1", "g4");
  await until(() => Boolean(store().warning));
  store().playOn();
  ok("playing on lets the rival answer", await answered() && !store().warning && store().helped === 2);
  const again = new Chess(HANGS);
  useGameStore.setState({ game: again as never, snap: snapshot(again as never) });
  store().move("d1", "g4");
  ok("the same danger isn't named a second time", await answered());

  coach.set("off");
  at("pip", HANGS);
  store().move("d1", "g4");
  ok("switched off, the coach says nothing", await answered());
  store().undo();
  ok("and moves still go back", store().snap.fen === HANGS);
  coach.set("on");

  at("vex", HANGS);
  store().move("d1", "g4");
  ok("no coach against a strong rival", await answered());
  store().undo();
  ok("and nothing goes back", plies() === 2 && store().helped === 0);

  store().startMatch("pip", "b");
  await until(() => plies() === 1 && !store().botThinking);
  store().undo();
  ok("the rival's first move stays", plies() === 1 && store().helped === 0);

  at("pip", MATE);
  store().move("g1", "g6");
  ok("stalemate by accident can be taken back", await until(() => Boolean(store().warning)) && !store().result);
  store().undo();
  store().move("g1", "g7");
  ok("a match won with help raises no rating", await until(() => store().result?.pending === false) && store().result!.outcome === "win" && store().result!.helped && store().result!.ratingAfter === store().result!.ratingBefore);
  at("pip", MATE);
  store().move("g1", "g7");
  ok("a match won alone does", await until(() => store().result?.pending === false) && !store().result!.helped && store().result!.ratingAfter > store().result!.ratingBefore);
  at("vex", MATE);
  void store().requestHint();
  await until(() => Boolean(store().hint));
  store().move("g1", "g7");
  ok("a hint is help, too", await until(() => store().result?.pending === false) && store().result!.helped && store().result!.ratingAfter === store().result!.ratingBefore);
  at("pip", MATE); // against Vex a newcomer has nothing to lose
  void store().requestHint();
  await until(() => Boolean(store().hint));
  store().resignMatch();
  ok("a match lost with help still lowers it", await until(() => store().result?.pending === false) && store().result!.ratingAfter < store().result!.ratingBefore);
  store().exitMatch();
  think = SLOWER;
}

// The engine client itself.
{
  const engine = createEngine();
  const seen: number[] = [];
  const review = await engine.run("review", ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"], { depth: 1 }, (done) => seen.push(done));
  ok("a review reports its progress", seen.join() === "1,2,3,4,5" && review.perMove.length === 5);
  const before = started;
  let answered = false;
  void engine.run("hint", "4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", { maxDepth: 1 }).then(() => { answered = true; });
  engine.stop();
  await wait(SLOWER + 100);
  ok("stop() drops the work in progress", !answered);
  const hint = await engine.run("hint", "4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", { maxDepth: 1 });
  ok("the engine starts again after stop()", hint?.uci === "e4d5" && started === before + 1);
  const others = running - 1;
  engine.stop();
  ok("stop() keeps an idle engine for the next question", running === others + 1);
  engine.close();
  ok("close() frees its thread", running === others);
}

// A phone whose worker fails still gets its answer, whichever way it fails.
for (const how of ["reports an error", "never answers", "can't be made"] as const) {
  broken = how;
  const engine = createEngine();
  const idle = running;
  const ask = () => Promise.race([engine.run("hint", "4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1", { maxDepth: 1 }).catch(() => undefined), wait(1000)]);
  ok(`a worker that ${how}: the engine still answers`, ((await ask()) as { uci: string } | undefined)?.uci === "e4d5");
  const before = started;
  ok(`a worker that ${how}: it isn't tried again`, ((await ask()) as { uci: string } | undefined)?.uci === "e4d5" && started === before);
  ok(`a worker that ${how}: its thread is freed`, how === "reports an error" || running === idle);
  let late = false;
  void engine.run("review", ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"], { depth: 1 }).then(() => { late = true; });
  engine.close();
  await wait(300);
  ok(`a worker that ${how}: a stopped question gets no late answer`, !late);
}
broken = false;

// Patience runs out on silence, not on long work: a review that keeps reporting is left alone.
{
  const engine = createEngine();
  think = 0;
  const before = started;
  const review = await engine.run("review", Array.from({ length: 60 }, (_, i) => ["g1f3", "g8f6", "f3g1", "f6g8"][i % 4]), { depth: 2 });
  ok("a long review that shows progress keeps its worker", review.perMove.length === 60 && started === before + 1);
  engine.close();
}

// The review must judge the piece that was chosen, not always a queen.
{
  const frames = buildReplay({ sans: ["a4", "h5", "a5", "h4", "a6", "h3", "axb7", "hxg2", "bxa8=N", "gxh1=Q"] })!;
  const uci = frames.slice(1).map(frameUci);
  ok("a promotion keeps its piece", uci.at(-2) === "b7a8n" && uci.at(-1) === "g2h1q");
  ok("ordinary moves stay four letters", uci[0] === "a2a4");
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All match checks passed");
process.exit(0);
