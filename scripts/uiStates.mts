/** The screens and key states that the UI audit opens, each with the steps that lead there. */
import { Chess, type Square } from "chess.js";
import type { Page } from "playwright";
import { ALL_LESSONS, TIER0_BOSS, lessonById, lessonsForTier } from "@/content/academy";
import { BEGINNER_PUZZLES } from "@/content/puzzles/beginner";
import { OPENINGS } from "@/content/openings";
import { lessonSteps } from "@/domain/academy/lessonRun";
import type { LessonStep } from "@/domain/academy/lessonSteps";
import { dailyPuzzleId } from "@/domain/training/dailyPuzzle";

export interface State {
  name: string;
  path: string;
  /** Start without the "already onboarded" mark. */
  firstLaunch?: boolean;
  /** Database rows and local storage to write before the screen is judged. */
  seed?: Record<string, object[]>;
  local?: Record<string, string>;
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
  matches: [match(1, "pip", "Pip the Pawn", "win"), match(2, "bramble", "Bramble the Rook", "win"), match(3, "gallop", "Gallop the Knight", "loss")],
  puzzleAttempts: BEGINNER_PUZZLES.slice(0, 12).map((p, i) => ({
    puzzleId: p.id, theme: p.theme, correct: i % 4 !== 3, attemptedMove: p.correctUci, correctMove: p.correctUci,
    ratingBefore: 700, ratingAfter: 712, xpAwarded: 10, attemptedAt: i + 1,
  })),
};

/* ---------- moves on the board ---------- */

export const tap = (page: Page, square: string) => page.locator(`[data-square="${square}"]`).first().click();
export async function play(page: Page, uci: string) {
  await tap(page, uci.slice(0, 2));
  await tap(page, uci.slice(2, 4));
}
/** A legal move that is not the answer. */
export function wrongMove(fen: string, right: string): string {
  const m = new Chess(fen).moves({ verbose: true }).find((v) => v.from + v.to !== right.slice(0, 4) && !v.promotion && !v.san.endsWith("#"))!;
  return m.from + m.to;
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first().click();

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

const daily = BEGINNER_PUZZLES.find((p) => p.id === dailyPuzzleId(DAY))!;
const startMatch = async (page: Page) => {
  await page.getByText("Pip the Pawn").first().click();
  await button(page, /START MATCH/);
  await page.locator('[data-square="e2"]').first().waitFor();
};

/** A player with some history, whose name is as long as the app allows. */
const player = { seed: PLAYER, local: { "rang-player-name": "Maximilian Fox" } };

export const STATES: State[] = [
  { name: "welcome", path: "/", firstLaunch: true },
  { name: "welcome-hero", path: "/", firstLaunch: true, go: (p) => button(p, /NEXT/) },
  { name: "home-new", path: "/" },
  { name: "home", path: "/", ...player },
  { name: "settings", path: "/", go: (p) => button(p, "Settings") },
  { name: "shop", path: "/", ...player, go: (p) => button(p, "Open shop") },
  { name: "academy-new", path: "/academy/" },
  { name: "academy", path: "/academy/", ...player },
  { ...lessonAt("coordinates", 0) },
  { ...lessonAt("coordinates", 1) },
  { ...lessonAt("coordinates", 2) },
  { ...lessonAt("captures", 2, async (p) => {
    const step = lessonSteps(lessonById("captures")!)[2];
    if (step.type === "make-move") await play(p, wrongMove(step.fen, [step.correctUci].flat()[0]));
  }, upTo("captures")), name: "lesson-wrong-move" },
  { ...lessonAt("coordinates", 4, (p) => button(p, /a1, a dark/)), name: "lesson-wrong-choice" },
  { ...lessonAt("stalemate", 3, undefined, upTo("stalemate")) },
  { name: "lesson-done", path: "/academy/coordinates/", go: (p) => playLesson(p, "coordinates") },
  { name: "lesson-locked", path: "/academy/checkmate/" },
  { name: "trial-locked", path: `/academy/boss/${TIER0_BOSS.id}/` },
  { name: "trial", path: `/academy/boss/${TIER0_BOSS.id}/`, seed: { lessonProgress: done(tier0) }, go: (p) => p.getByText(TIER0_BOSS.questions[0].choices[TIER0_BOSS.questions[0].correctIndex], { exact: true }).click() },
  { name: "trial-passed", path: `/academy/boss/${TIER0_BOSS.id}/`, seed: { lessonProgress: done(tier0) }, go: async (p) => {
    for (const q of TIER0_BOSS.questions) {
      await p.getByText(q.choices[q.correctIndex], { exact: true }).click();
      await button(p, /Next question|Finish trial/);
    }
  } },
  { name: "puzzle", path: "/puzzles/?daily=1", ...player },
  { name: "puzzle-wrong", path: "/puzzles/?daily=1", ...player, go: (p) => play(p, wrongMove(daily.fen, daily.correctUci)) },
  { name: "puzzle-solved", path: "/puzzles/?daily=1", ...player, go: (p) => play(p, daily.correctUci) },
  { name: "puzzle-climb", path: "/puzzles/?climb=1", ...player },
  { name: "play", path: "/play/", ...player },
  { name: "play-setup", path: "/play/", go: async (p) => { await p.getByText("Pip the Pawn").first().click(); } },
  { name: "match", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2500); } },
  { name: "match-hint", path: "/play/", go: async (p) => { await startMatch(p); await button(p, /Hint/); await p.waitForTimeout(1500); } },
  { name: "match-over", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2000); await button(p, /Resign/); await p.waitForTimeout(400); } },
  { name: "review", path: "/play/review/?id=1", ...player, go: (p) => p.getByText("All moves checked").waitFor() },
  // The engine's file never arrives, so the review stays in its working state.
  { name: "review-working", path: "/play/review/?id=1", ...player, go: async (p) => { await p.route(/turbopack-worker/, () => {}); await p.reload(); await p.getByRole("progressbar").waitFor(); } },
  { name: "openings", path: "/openings/", ...player },
  { name: "opening", path: `/openings/${OPENINGS[0].id}/` },
  { name: "opening-wrong", path: `/openings/${OPENINGS[0].id}/`, go: (p) => play(p, "a2a3") },
  { name: "profile-new", path: "/profile/" },
  { name: "profile", path: "/profile/", ...player },
  { name: "profile-badge", path: "/profile/", ...player, go: async (p) => { await p.getByText("Achievements").first().scrollIntoViewIfNeeded(); await p.locator("button:has-text('!')").first().click(); } },
  { name: "about", path: "/about/" },
  { name: "offline", path: "/offline/" },
  { name: "unsaved", path: "/", expect: /blocked/, go: async (p) => {
    await p.addInitScript(() => { indexedDB.open = () => { throw new Error("blocked"); }; });
    await p.reload();
    await p.getByRole("alert").filter({ hasText: /can't be saved/ }).waitFor();
  } },
  // The board's file fails to load.
  { name: "error", path: "/play/", expect: /ERR_FAILED|chunk/i, go: async (p) => {
    await p.route(/chunks/, (r) => r.abort());
    await p.getByText("Practice Board").click();
    await p.getByText("This screen broke").waitFor();
  } },
  { name: "not-found", path: "/nowhere/", expect: /404/ },
];

export { ALL_LESSONS, BEGINNER_PUZZLES, DAY, PLAYER, daily, done };
export type { Square };
