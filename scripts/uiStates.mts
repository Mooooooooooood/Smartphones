/** The screens and key states that the UI audit opens, each with the steps that lead there. */
import { Chess, type Square } from "chess.js";
import type { Browser, BrowserContextOptions, Page } from "playwright";
import { TIER0_BOSS, lessonById, lessonsForTier } from "@/content/academy";
import { HANDMADE, loadPuzzles, type Puzzle } from "@/content/puzzles";
import { OPENINGS, type Opening } from "@/content/openings";
import { PIECE_NAMES } from "@/domain/chess/men";
import { whyNot } from "@/domain/puzzles/explain";
import { lessonSteps } from "@/domain/academy/lessonRun";
import type { LessonStep } from "@/domain/academy/lessonSteps";
import { dailyPuzzle } from "@/domain/training/dailyPuzzle";
import { returningPlayer, seed } from "./browser.mts";
import { LOST_GAME } from "./sampleGame.mts";

export interface State {
  name: string;
  path: string;
  /** Start without the "already onboarded" mark. */
  firstLaunch?: boolean;
  /** Database rows and local storage to write before the screen is judged. */
  seed?: Record<string, object[]>;
  local?: Record<string, string>;
  /** The hour of the game's world, when the state is about it; otherwise day, and night in the last view. */
  time?: "dawn" | "dusk";
  /** Console errors that belong to this state. */
  expect?: RegExp;
  go?: (page: Page) => Promise<void>;
}

const DAY = "2026-12-29"; // the audit runs on this fixed date

/* ---------- rows for a player with some history ---------- */

const done = (ids: string[]) => ids.map((lessonId) => ({ lessonId, status: "completed", stars: 3, score: 3, completedAt: 1 }));
const tier0 = lessonsForTier(0).map((l) => l.id);
const boss = { bossId: TIER0_BOSS.id, tier: 0, passed: true, score: 5, total: 5, xpAwarded: 50, completedAt: 1 };
const GAME = ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"];
const match = (id: number, opponentId: string, opponentName: string, result: string) => ({
  id, opponentId, opponentName, result, reason: "checkmate", userColor: "w", moves: 4, pgn: "", sans: GAME,
  xpAwarded: result === "win" ? 40 : 8, ratingBefore: 540, ratingAfter: result === "win" ? 552 : 531, startedAt: 1, finishedAt: id,
});
const PLAYER = {
  profile: [{
    id: "me", xp: 1240, coins: 365, streak: 5, lastActiveDate: DAY, puzzleRating: 742, bestPuzzleRating: 760, playRating: 560,
    owned: {}, consumables: { "consumable-hint": 2, "consumable-skip": 1 }, updatedAt: 1,
  }],
  lessonProgress: done([...tier0, ...lessonsForTier(1).slice(0, 3).map((l) => l.id)]),
  bossResults: [boss],
  matches: [match(1, "pip", "Pip the Pawn", "win"), match(2, "bramble", "Bramble the Rook", "win"), { ...match(3, "gallop", "Gallop the Knight", "loss"), moves: 24, sans: LOST_GAME.match(/[A-Za-z][\w+#=-]+/g) }],
  puzzleAttempts: HANDMADE.slice(0, 12).map((p, i) => ({
    puzzleId: p.id, theme: p.theme, correct: i % 4 !== 3, attemptedMove: p.line[0], correctMove: p.line[0],
    ratingBefore: 700, ratingAfter: 712, xpAwarded: 10, attemptedAt: i + 1,
  })),
};

/* ---------- moves on the board ---------- */

export const tap = (page: Page, square: string) => page.locator(`[data-square="${square}"]`).first().click();
export async function play(page: Page, uci: string) {
  await tap(page, uci.slice(0, 2));
  await tap(page, uci.slice(2, 4));
  if (uci[4]) await page.getByRole("dialog", { name: /new piece/ }).getByRole("button", { name: PIECE_NAMES[uci[4] as "q"], exact: true }).click();
}
/** A whole solution: each move, then the opponent's answer, until the board takes the next one. */
export async function solve(page: Page, line: string[]) {
  for (let i = 0; i < line.length; i += 2) {
    await page.locator(".board [data-grab]").first().waitFor();
    await play(page, line[i]);
    if (line[i + 1]) await page.locator(`.board:has([data-grab]) [data-square="${line[i + 1].slice(2, 4)}"][data-mark="to"]`).waitFor();
  }
}
/** The wrong first move whose reason is the longest: one that the opponent answers on the board, or one that just goes back. */
export function wrongTry({ fen, line }: Puzzle, answered: boolean): string | undefined {
  const said = (uci: string) => whyNot(fen, uci, line)!;
  return new Chess(fen).moves({ verbose: true }).filter((m) => m.lan !== line[0] && !m.promotion && !m.san.endsWith("#") && Boolean(said(m.lan).reply) === answered).sort((a, b) => said(b.lan).text.length - said(a.lan).text.length)[0]?.lan;
}
/** A legal move that is not the answer. */
export function wrongMove(fen: string, right: string): string {
  const m = new Chess(fen).moves({ verbose: true }).find((v) => v.from + v.to !== right.slice(0, 4) && !v.promotion && !v.san.endsWith("#"))!;
  return m.from + m.to;
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first().click();

/** From the Play tab into a match with White. */
export async function startMatch(page: Page, name = "Pip the Pawn") {
  await page.getByRole("radio", { name: new RegExp(`^${name}`) }).click();
  await button(page, /^Play /);
  await page.locator('[data-square="e2"]').waitFor();
}
export async function resign(page: Page) {
  await button(page, "Resign");
  await page.getByRole("dialog").getByRole("button", { name: "Resign" }).click();
}
/** The replies in the trainer come by themselves; a new opening is played along the lights first and then from memory. */
export async function finishOpening(page: Page, opening: Opening) {
  const line = opening.lines[0];
  for (const end of ["That is the line", "Line complete"]) {
    const game = new Chess();
    for (const [i, { san }] of line.entries()) {
      const move = game.move(san);
      if ((move.color === "w") === (opening.side === "white")) await play(page, move.from + move.to);
      await (i + 1 < line.length ? page.locator(`.board[aria-label*="move ${i + 1}."]`) : page.getByText(end, { exact: true })).waitFor();
    }
    if (end === "That is the line") await button(page, "Now from memory");
  }
}

export async function solveStep(page: Page, step: LessonStep) {
  if (step.type === "tap-square" || step.type === "tap-piece") await tap(page, step.targets[0]);
  else if (step.type === "make-move") await play(page, [step.correctUci].flat()[0]);
  else if (step.type === "multiple-choice") await page.getByText(step.choices[step.correctIndex], { exact: true }).click();
  else if (step.type === "true-false") await button(page, step.answer ? /True/ : /False/);
}
export async function playLesson(page: Page, id: string, stopBefore = Infinity) {
  const steps = lessonSteps(lessonById(id)!);
  for (const [i, step] of steps.entries()) {
    if (i >= stopBefore) return;
    await solveStep(page, step);
    await button(page, /^(Continue|Finish)/);
  }
}
const lessonAt = (id: string, step: number, then?: (page: Page) => Promise<void>, seed?: State["seed"]): State => ({
  name: `lesson-${lessonSteps(lessonById(id)!)[step].type}`,
  path: `/academy/${id}/`,
  seed,
  go: async (page) => { await playLesson(page, id, step); await then?.(page); },
});
const upTo = (id: string) => ({ lessonProgress: done(tier0.slice(0, tier0.indexOf(id))) });

/** A player with some history, whose name is as long as the app allows. */
const LOCAL = { "rang-player-name": "Maximilian Fox", "rang-celeb-seeded": "1", "rang-seen-level": "99", "rang-seen-streak": DAY, "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true, queen: true, king: true }) };
const book = await loadPuzzles();
const daily = dailyPuzzle(book, DAY);
/** The day's puzzle may be one where every mistake is of the same kind; this one allows both. */
const slip = book.puzzles.find((p) => wrongTry(p, true) && wrongTry(p, false))!;
/** A player who has missed just this puzzle, and before there were cards: it waits in "Your mistakes". */
const missed = ({ id, theme, line }: Puzzle) => ({ seed: { profile: PLAYER.profile, puzzleAttempts: [{ puzzleId: id, theme, correct: false, attemptedMove: "a1a2", correctMove: line[0], ratingBefore: 742, ratingAfter: 742, xpAwarded: 0, attemptedAt: 1 }] }, local: LOCAL });
const oneLine = OPENINGS.find((o) => o.lines.length === 1)!; // no branches, so every move is known in advance
const trial = `/academy/boss/${TIER0_BOSS.id}/`;
const answer = (page: Page, q: (typeof TIER0_BOSS.questions)[number], right: boolean) => page.getByText(q.choices[right ? q.correctIndex : (q.correctIndex + 1) % q.choices.length], { exact: true }).click();
const wholeTrial = (right: boolean) => async (page: Page) => {
  await button(page, "Begin the trial");
  for (const q of TIER0_BOSS.questions) {
    await answer(page, q, right);
    await button(page, /Next question|Finish trial/);
  }
};
const reviewed = (page: Page) => page.getByRole("button", { name: /First moment|Done/ }).waitFor({ timeout: 40_000 });
const promote = async (page: Page) => {
  await button(page, /^Practice board/);
  for (const uci of ["a2a4", "b7b5", "a4b5", "a7a6", "b5a6", "h7h6", "a6a7", "h6h5", "a7b8"]) await play(page, uci);
};

const player = { seed: PLAYER, local: LOCAL };

export const STATES: State[] = [
  { name: "welcome", path: "/", firstLaunch: true },
  { name: "home-new", path: "/" },
  { name: "home", path: "/", ...player },
  { name: "home-dawn", path: "/", ...player, time: "dawn" },
  { name: "home-dusk", path: "/", ...player, time: "dusk" },
  { name: "new-hero", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true }) }, go: (p) => p.getByRole("dialog", { name: "A new hero" }).waitFor() },
  { name: "level-up", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-level": "1" }, go: (p) => p.getByRole("dialog", { name: /^Level/ }).waitFor() },
  { name: "streak", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-streak": "" }, go: (p) => p.getByRole("dialog", { name: /in a row/ }).waitFor() },
  { name: "settings", path: "/", ...player, go: (p) => button(p, "Settings") },
  { name: "settings-erase", path: "/", ...player, go: async (p) => { await button(p, "Settings"); await button(p, /^Reset/); } },
  ...(["Boards", "Pieces", "Heroes", "Titles", "Items"]).map((part): State => ({ name: `shop-${part.toLowerCase()}`, path: "/", ...player, go: async (p) => { await button(p, "Open shop"); await p.getByRole("radio", { name: part }).click(); await p.getByRole("dialog").getByRole("listitem").nth(1).getByRole("button").click(); } })),
  { name: "academy-new", path: "/academy/" },
  // Opens with the next lesson in view, above the tab bar.
  { name: "academy", path: "/academy/", ...player, go: async (p) => { await p.waitForFunction(() => document.querySelector(".stop .btn-gold")!.getBoundingClientRect().bottom < document.querySelector(".tabbar")!.getBoundingClientRect().top); } },
  { name: "academy-locked", path: "/academy/", ...player, go: async (p) => { if (await p.getByRole("button", { name: "World after this one" }).isVisible()) await button(p, "World after this one"); await p.locator("button.stop").first().click(); } },
  { name: "academy-chest", path: "/academy/", seed: { lessonProgress: done(tier0.slice(0, 4)) }, go: (p) => button(p, /^Chest/) },
  { name: "academy-trial", path: "/academy/", seed: { lessonProgress: done(tier0) } },
  { ...lessonAt("coordinates", 0) },
  { ...lessonAt("coordinates", 1) },
  { ...lessonAt("coordinates", 2) },
  { ...lessonAt("coordinates", 2, (p) => solveStep(p, lessonSteps(lessonById("coordinates")!)[2])), name: "lesson-right" },
  { ...lessonAt("captures", 2, async (p) => {
    const step = lessonSteps(lessonById("captures")!)[2];
    if (step.type === "make-move") await play(p, wrongMove(step.fen, [step.correctUci].flat()[0]));
  }, upTo("captures")), name: "lesson-wrong-move" },
  { ...lessonAt("captures", 2, (p) => button(p, "Hint"), upTo("captures")), name: "lesson-hint" },
  { ...lessonAt("coordinates", 4, (p) => button(p, /a1, a dark/)), name: "lesson-wrong-choice" },
  { ...lessonAt("stalemate", 3, undefined, upTo("stalemate")) },
  { name: "lesson-done", path: "/academy/coordinates/", go: (p) => playLesson(p, "coordinates") },
  { name: "lesson-locked", path: "/academy/checkmate/" },
  { name: "lesson-nowhere", path: "/academy/", go: async (p) => { await p.goto(p.url() + "no-such-lesson/"); }, expect: /404/ },
  { name: "trial-locked", path: trial },
  { name: "trial-start", path: trial, seed: { lessonProgress: done(tier0) } },
  { name: "trial", path: trial, seed: { lessonProgress: done(tier0) }, go: async (p) => { await button(p, "Begin the trial"); await answer(p, TIER0_BOSS.questions[0], true); } },
  { name: "trial-wrong", path: trial, seed: { lessonProgress: done(tier0) }, go: async (p) => { await button(p, "Begin the trial"); await answer(p, TIER0_BOSS.questions[0], false); } },
  { name: "trial-passed", path: trial, seed: { lessonProgress: done(tier0) }, go: wholeTrial(true) },
  { name: "trial-failed", path: trial, seed: { lessonProgress: done(tier0) }, go: wholeTrial(false) },
  { name: "puzzles-new", path: "/puzzles/" },
  { name: "puzzles", path: "/puzzles/", ...player },
  { name: "puzzle", path: "/puzzles/?daily=1", ...player },
  { name: "puzzle-wrong", path: "/puzzles/?review=1", ...missed(slip), go: async (p) => { await play(p, wrongTry(slip, true)!); await p.getByRole("button", { name: "Take it back" }).waitFor(); } },
  { name: "puzzle-missed", path: "/puzzles/?review=1", ...missed(slip), go: (p) => play(p, wrongTry(slip, false)!) },
  // The third miss shows the whole way.
  { name: "puzzle-way", path: "/puzzles/?review=1", ...missed(slip), go: async (p) => { for (let i = 0; i < 3; i++) { await play(p, wrongTry(slip, false)!); await p.waitForTimeout(500); } } },
  { name: "puzzle-hint", path: "/puzzles/?daily=1", ...player, go: (p) => button(p, /^Hint/) },
  { name: "puzzle-solved", path: "/puzzles/?daily=1", ...player, go: async (p) => { await solve(p, daily.line); await p.getByText("Climb on").waitFor(); } },
  { name: "puzzle-climb", path: "/puzzles/?climb=1", ...player },
  { name: "puzzle-set", path: "/puzzles/?review=1", ...missed(daily), go: async (p) => { await solve(p, daily.line); await button(p, "How did it go?"); } },
  { name: "puzzles-none-due", path: "/puzzles/?review=1" },
  { name: "play-new", path: "/play/" },
  { name: "play", path: "/play/", ...player },
  { name: "match", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2500); } },
  { name: "match-hint", path: "/play/", go: async (p) => { await startMatch(p); await button(p, "Hint"); await p.getByRole("button", { name: "Thanks" }).waitFor(); } },
  { name: "match-resign", path: "/play/", go: async (p) => { await startMatch(p); await button(p, "Resign"); } },
  { name: "match-over", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2000); await resign(p); await p.waitForTimeout(400); } },
  { name: "match-result", path: "/play/", ...player, go: async (p) => { await startMatch(p); await play(p, "e2e4"); await resign(p); await button(p, "Continue"); await p.getByRole("link", { name: "Look through the game" }).waitFor(); } },
  { name: "practice", path: "/play/", go: async (p) => { await button(p, /^Practice board/); for (const uci of ["f2f3", "e7e5", "g2g4", "d8h4"]) await play(p, uci); } },
  { name: "promotion", path: "/play/", go: promote },
  { name: "review", path: "/play/review/?id=3", ...player, go: reviewed },
  { name: "review-moment", path: "/play/review/?id=3", ...player, go: async (p) => { await reviewed(p); await button(p, "First moment"); } },
  { name: "review-shown", path: "/play/review/?id=3", ...player, go: async (p) => { await reviewed(p); await button(p, "First moment"); await button(p, "Show me"); } },
  // The engine's file never arrives, so the review stays in its working state.
  { name: "review-working", path: "/play/review/?id=1", ...player, go: async (p) => { await p.route(/turbopack-worker/, () => {}); await p.reload(); await p.getByRole("progressbar").waitFor(); } },
  { name: "review-missing", path: "/play/review/?id=77" },
  { name: "openings", path: "/openings/", ...player },
  { name: "opening", path: `/openings/${OPENINGS[0].id}/` },
  { name: "opening-wrong", path: `/openings/${OPENINGS[0].id}/`, go: (p) => play(p, "a2a3") },
  { name: "opening-done", path: `/openings/${oneLine.id}/`, go: (p) => finishOpening(p, oneLine) },
  { name: "profile-new", path: "/profile/" },
  { name: "profile", path: "/profile/", ...player },
  { name: "profile-badge", path: "/profile/", ...player, go: (p) => button(p, /take 30 coins/) },
  { name: "about", path: "/about/" },
  { name: "offline", path: "/offline/" },
  { name: "unsaved", path: "/", expect: /blocked/, go: async (p) => {
    await p.addInitScript(() => { indexedDB.open = () => { throw new Error("blocked"); }; });
    await p.reload();
    await p.getByRole("alert").filter({ hasText: /can't be read/ }).waitFor();
  } },
  // Settings asks the browser a question that now fails.
  { name: "error", path: "/", expect: /broken on purpose/, go: async (p) => {
    await p.evaluate(() => { window.matchMedia = () => { throw new Error("broken on purpose"); }; });
    await button(p, "Settings");
    await p.getByText("This screen broke").waitFor();
  } },
  { name: "not-found", path: "/nowhere/", expect: /404/ },
];

/** An empty page in a browser of its own, at ten in the morning of the fixed day. */
export async function newPage(browser: Browser, state: State, options: BrowserContextOptions) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "light", reducedMotion: "reduce", hasTouch: true, serviceWorkers: "block", ...options });
  await context.addInitScript("globalThis.__name = (f) => f"); // tsx wraps named functions with this helper
  if (!state.firstLaunch) await returningPlayer(context);
  await context.clock.setFixedTime(new Date(`${DAY}T10:00:00`));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  return page;
}

/** Gives the page the state's player and walks to the state. */
export async function reach(page: Page, url: string, state: State) {
  if (state.seed) { await page.goto(url); await seed(page, state.seed); }
  if (state.local) await page.evaluate((local) => Object.assign(localStorage, local), state.local);
  await page.goto(url + state.path, { waitUntil: "load" });
  await page.waitForTimeout(350);
  await state.go?.(page);
}

export { book, DAY, PLAYER, daily, done };
export type { Square };
