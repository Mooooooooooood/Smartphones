/**
 * Times what a player on a slow phone feels: how long the screen is blocked while the strongest bot
 * thinks or a 30-move game is reviewed, how fast that bot answers and how long the review takes.
 *
 *   npx tsx scripts/perfCheck.mts [--moves 8]
 *
 * Needs an export first (`npm run build:static`). Exits 1 when a limit is broken.
 *
 * Chromium's own CPU throttle slows the page but not its workers, which would flatter an engine that
 * runs in one. So the whole browser process is paused three quarters of the time instead, and the
 * slowdown that really results is measured on both threads and printed.
 */
import { spawn } from "node:child_process";
import { Chess } from "chess.js";
import type { Browser, Page } from "playwright";
import { OPPONENTS } from "@/content/opponents";
import { searchBestMove } from "@/domain/chess/search";
import { launch, returningPlayer, seed, serveOut } from "./browser.mts";
import { play } from "./uiStates.mts";

const LIMIT = { blockMs: 200, replyMs: 3000, reviewMs: 30_000 }; // the rubric's numbers
const MOVES = Number(process.argv[process.argv.indexOf("--moves") + 1]) || 8;
const RUN_MS = 2.5; // out of every 10 ms

// A real 30-move game (60 half-moves), so the review has middlegame and endgame positions to chew on.
const GAME = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. c4 c6 12. cxb5 axb5 13. Nc3 Bb7 14. Bg5 b4 15. Nb1 h6 16. Bh4 c5 17. dxe5 Nxe4 18. Bxe7 Qxe7 19. exd6 Qf6 20. Nbd2 Nxd6 21. Nc4 Nxc4 22. Bxc4 Nb6 23. Ne5 Rae8 24. Bxf7+ Rxf7 25. Nxf7 Rxe1+ 26. Qxe1 Kxf7 27. Qe3 Qg5 28. Qxg5 hxg5 29. b3 Ke6 30. a3 Kd6";

/** Pause every renderer 7.5 ms out of 10. */
async function slowDown(browser: Browser) {
  const { processInfo } = await (await browser.newBrowserCDPSession()).send("SystemInfo.getProcessInfo");
  const pids = processInfo.filter((p) => p.type === "renderer").map((p) => p.id);
  const code = `const pids=process.argv.slice(1).map(Number),lock=new Int32Array(new SharedArrayBuffer(4)),nap=(ms)=>Atomics.wait(lock,0,0,ms);
    for(;;){for(const p of pids)process.kill(p,"SIGSTOP");nap(${10 - RUN_MS});for(const p of pids)process.kill(p,"SIGCONT");nap(${RUN_MS})}`;
  const child = spawn(process.execPath, ["-e", code, ...pids.map(String)], { stdio: "ignore" });
  return () => {
    child.kill("SIGKILL");
    for (const pid of pids) process.kill(pid, "SIGCONT");
  };
}

/** The same sum on the page's thread and in a worker, in ms. */
const speed = (page: Page) => page.evaluate(async () => {
  const loop = "(() => { const t = performance.now(); let x = 0; for (let i = 0; i < 2e7; i++) x = (x * 31 + i) | 0; return performance.now() - t + (x & 0); })()";
  const inWorker = await new Promise<number>((resolve) => {
    const worker = new Worker(URL.createObjectURL(new Blob([`postMessage(${loop})`])));
    worker.onmessage = (e) => { resolve(e.data); worker.terminate(); };
  });
  return { page: (0, eval)(loop) as number, worker: inWorker };
});

type Beats = { __gaps: number[] };
const longestBlock = (page: Page) => page.evaluate(() => {
  const w = window as never as Beats;
  const worst = Math.max(0, ...w.__gaps);
  w.__gaps = [];
  return Math.round(worst);
});

const { url, close } = await serveOut();
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block" });
await context.addInitScript("globalThis.__name = (f) => f"); // tsx wraps named functions with this helper
await context.addInitScript(() => {
  const w = window as never as Beats;
  w.__gaps = [];
  let last = performance.now();
  const beat = () => { const now = performance.now(); w.__gaps.push(now - last); last = now; setTimeout(beat, 0); };
  beat();
});
await returningPlayer(context);
const page = await context.newPage();
await page.goto(url);
const game = new Chess();
game.loadPgn(GAME);
await seed(page, { matches: [{ id: 1, opponentId: "onyx", opponentName: "Onyx the King", result: "win", reason: "resignation", userColor: "w", moves: 60, pgn: "", sans: game.history(), xpAwarded: 100, ratingBefore: 400, ratingAfter: 424, startedAt: 1, finishedAt: 2 }] });

await speed(page); // warm-up
const before = await speed(page);
let release = await slowDown(browser);
const during = await speed(page);
console.log(`CPU slowdown: page ${(during.page / before.page).toFixed(1)}x, worker ${(during.worker / before.worker).toFixed(1)}x\n`);
const failures: string[] = [];
const judge = (what: string, value: number, limit: number) => { if (value > limit) failures.push(`${what}: ${value} ms, limit ${limit} ms`); };

try {
  /* ---------- the strongest bot ---------- */
  const strongest = [...OPPONENTS].sort((a, b) => b.rating - a.rating)[0];
  release();
  await page.goto(`${url}/play/`);
  await page.getByText(strongest.name).last().click();
  await page.getByRole("button", { name: /START MATCH/ }).click();
  await page.locator('[data-square="e2"]').first().waitFor();
  release = await slowDown(browser);
  await page.waitForTimeout(500);
  const saved = () => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => { const open = indexedDB.open("tabiya"); open.onsuccess = () => resolve(open.result); });
    const row = await new Promise<{ value: string }>((resolve) => { const get = db.transaction("kv").objectStore("kv").get("activeGamePgn"); get.onsuccess = () => resolve(get.result); });
    db.close();
    return row.value;
  });
  console.log(`${strongest.name}, reply and longest block of the screen per move`);
  const replies: number[] = [], blocks: number[] = [];
  const match = new Chess();
  for (let n = 1; n <= MOVES && !match.isGameOver(); n++) {
    const mine = searchBestMove(match.fen(), { maxDepth: 2, nodeBudget: 20_000 })!.uci;
    await longestBlock(page);
    const from = mine.slice(0, 2), to = mine.slice(2, 4);
    await page.locator(`[data-square="${from}"]`).first().click();
    const sent = Date.now();
    await page.locator(`[data-square="${to}"]`).first().click();
    match.move({ from, to, promotion: "q" });
    let pgn = "";
    while (Date.now() - sent < 20_000) {
      pgn = await saved();
      const now = new Chess();
      now.loadPgn(pgn);
      if (now.history().length > match.history().length) break;
      await page.waitForTimeout(25);
    }
    const reply = Date.now() - sent;
    match.loadPgn(pgn);
    const block = await longestBlock(page);
    replies.push(reply); blocks.push(block);
    console.log(`  ${String(n).padStart(2)}. ${match.history().slice(-2).join(" ").padEnd(12)} reply ${String(reply).padStart(5)} ms   screen blocked ${String(block).padStart(4)} ms`);
  }
  console.log(`  worst: reply ${Math.max(...replies)} ms, blocked ${Math.max(...blocks)} ms\n`);
  judge("strongest bot's reply", Math.max(...replies), LIMIT.replyMs);
  judge("screen blocked during a bot move", Math.max(...blocks), LIMIT.blockMs);

  /* ---------- a 30-move review ---------- */
  release();
  await page.goto(`${url}/profile/`);
  const history = page.locator('a[href*="/play/review"]').last(); // the oldest match is the seeded one
  await history.waitFor();
  release = await slowDown(browser);
  await page.waitForTimeout(500);
  await longestBlock(page);
  const opened = Date.now();
  await history.click();
  await page.locator('[data-square="e2"]').first().waitFor();
  const loading = await longestBlock(page);
  const progress = new Set<string>();
  let done = false;
  while (!done && Date.now() - opened < 60_000) {
    const now = await page.evaluate(() => ({
      bar: document.querySelector('[role="progressbar"][aria-label*="review" i]')?.getAttribute("aria-valuenow"),
      accuracy: /\d+%[\s\S]*\d+%/.test(document.body.innerText),
    }));
    if (now.bar) progress.add(now.bar);
    done = !now.bar && now.accuracy;
    await page.waitForTimeout(150);
  }
  const reviewMs = Date.now() - opened;
  const block = await longestBlock(page);
  console.log(`Game Review, 30 moves: ${done ? "finished" : "NOT finished"} after ${(reviewMs / 1000).toFixed(1)} s, screen blocked ${block} ms (${loading} ms while its screen opened), ${progress.size} progress steps shown\n`);
  judge("30-move review", reviewMs, LIMIT.reviewMs);
  judge("screen blocked during a review", block, LIMIT.blockMs);
  if (progress.size < 3) failures.push("the review shows no progress");
} finally {
  release();
  await browser.close();
  close();
}
console.log(failures.length ? `FAIL\n  ${failures.join("\n  ")}` : "PASS  every limit held");
process.exit(failures.length ? 1 : 0);
