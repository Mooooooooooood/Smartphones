/** The screens and key states that the UI audit opens, each with the steps that lead there. */
import { Chess, type Square } from "chess.js";
import type { Browser, BrowserContextOptions, Page } from "playwright";
import { BOSSES, lessonById, lessonsForTier } from "@/content/academy";
import { MACHINES, PRIZES } from "@/content/capsules";
import { HANDMADE, loadPuzzles, type Puzzle } from "@/content/puzzles";
import { OPENINGS, type Opening } from "@/content/openings";
import { PIECE_NAMES } from "@/domain/chess/men";
import { warning, whyNot } from "@/domain/puzzles/explain";
import { DEFAULT_PUZZLE_RATING } from "@/domain/progression/rating";
import { drill, NEEDS, type Kit } from "@/domain/academy/drills";
import { knows, learn, solve as workOut, strongest } from "@/domain/academy/endgames";
import { dailyPuzzle } from "@/domain/training/dailyPuzzle";
import { trial, TRIAL, training } from "@/domain/training/practice";
import { SKILL } from "@/domain/training/srs";
import { answer, begin, way, type Task } from "@/domain/training/task";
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
  /** How one goes on where neither one gold button nor the board says it. */
  way?: string;
  go?: (page: Page) => Promise<void>;
}

const DAY = "2026-12-29"; // the audit runs on this fixed date

/* ---------- rows for a player with some history ---------- */

const done = (ids: string[]) => ids.map((lessonId) => ({ lessonId, status: "completed", completedAt: 1 }));
const [tier0, tier1] = [0, 1].map((t) => lessonsForTier(t).map((l) => l.id));
const boss = { bossId: BOSSES[0].id, tier: 0, passed: true, score: 9, total: 10, xpAwarded: 150, completedAt: 1 };
/** The card of a learned skill, due in so many days. */
export const skill = (lesson: string, box: number, days: number, best?: number) => ({ id: SKILL + lesson, box, dueAt: new Date(`${DAY}T00:00:00`).getTime() + days * 86_400_000, ...(best ? { best } : {}) });
const GAME = ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"];
export const match = (id: number, opponentId: string, opponentName: string, result: string) => ({
  id, opponentId, opponentName, result, reason: "checkmate", userColor: "w", moves: 4, pgn: "", sans: GAME,
  xpAwarded: result === "win" ? 40 : 8, ratingBefore: 540, ratingAfter: result === "win" ? 552 : 531, startedAt: 1, finishedAt: id,
});
/** Something was played so many days ago. */
const played = (ago: number) => ({ date: new Date(Date.parse(DAY) - ago * 86_400_000).toISOString().slice(0, 10), academyTaskDone: false, puzzleTaskDone: true, playTaskDone: false, bonusClaimed: false, completedAt: null, updatedAt: 1 });
const claim = (id: string) => ({ id, xpAwarded: 0, claimedAt: 1 });
const PLAYER = {
  // Twenty days, the last five of them with a day off in between, and the gifts for them taken.
  dailyTraining: [0, 1, 2, 4, 5, ...Array.from({ length: 15 }, (_, i) => 11 + i * 2)].map(played),
  rewardClaims: ["days-3", "days-7", "days-14"].map(claim),
  profile: [{
    id: "me", xp: 1240, coins: 365, streak: 5, lastActiveDate: DAY, puzzleRating: 742, bestPuzzleRating: 760, playRating: 560,
    owned: {}, consumables: { "consumable-hint": 2, "consumable-skip": 1 }, updatedAt: 1,
  }],
  lessonProgress: done([...tier0, ...tier1.slice(0, 3)]),
  bossResults: [boss],
  // Towers, houses, huts, two of them dark, and a camp.
  reviewState: [skill(tier0[0], 4, 40), skill(tier0[1], 4, 12), skill(tier0[2], 3, 9), skill(tier0[3], 0, 0, 2), skill(tier0[4], 2, 5), skill(tier0[5], 1, 2), skill(tier0[6], 0, 1), skill(tier1[0], 1, -1), skill(tier1[1], 0, 1)],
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
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first().click();

/** From the Play tab into a match with White. */
export async function startMatch(page: Page, name = "Pip the Pawn") {
  await page.getByRole("radio", { name: new RegExp(`^${name}`) }).click();
  await button(page, /^Play /);
  await page.locator('[data-square="e2"]').waitFor();
}
/** White moves until something can be given away, whatever the rival has answered, and then gives it away. */
export async function giveAway(page: Page) {
  for (const quiet of ["e2e4", "d1h5", "h5f3", "f3a3", "a3f3"]) {
    await page.locator(".board:has([data-grab])").waitFor();
    const men = Object.fromEntries(await page.locator(".board [data-piece]").evaluateAll((all) => (all as HTMLElement[]).map(({ dataset: { at, piece } }) => [at!, piece![0] === "w" ? piece![1] : piece![1].toLowerCase()])));
    const fen = `${[8, 7, 6, 5, 4, 3, 2, 1].map((row) => [..."abcdefgh"].map((file) => men[file + row] ?? "1").join("").replace(/1+/g, (x) => String(x.length))).join("/")} w - - 0 1`;
    const slip = new Chess(fen).moves({ verbose: true }).find((m) => m.piece === "q" && warning(fen, m.lan))?.lan;
    await play(page, slip ?? quiet);
    if (slip) return page.getByRole("button", { name: "Take it back" }).waitFor();
  }
}
export async function resign(page: Page) {
  await button(page, "Resign");
  await page.getByRole("dialog").getByRole("button", { name: "Resign" }).click();
}
/** Our side of an opening without branches; the replies come by themselves. */
export async function playLine(page: Page, { lines: [line], side }: Opening, end: string) {
  const game = new Chess();
  for (const [i, { san }] of line.entries()) {
    const move = game.move(san);
    if ((move.color === "w") === (side === "white")) await play(page, move.from + move.to);
    // "Or later": on a busy machine the reply can stand on the board before anyone looks.
    if (i + 1 < line.length) await page.waitForFunction((n) => Number(document.querySelector(".board")?.getAttribute("aria-label")?.match(/move (\d+)\./)?.[1]) >= n, i + 1);
    else await page.getByText(end, { exact: true }).waitFor();
  }
}
/** A new opening is played along the lights first and then from memory. */
export async function finishOpening(page: Page, opening: Opening) {
  await playLine(page, opening, "That is the line");
  await button(page, "Now from memory");
  await playLine(page, opening, "Line complete");
}

/* ---------- questions on a board ---------- */

/** A loaded die: whatever takes up `Math.random` in the page starts this same sequence, so a check rolls the same tasks. */
export const die = () => { let s = 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
/** Makes the tasks that a page makes, in the same order. */
export function maker(how: Partial<Kit> = {}): (lesson: string) => Task {
  const kit: Kit = { random: die(), book, rating: DEFAULT_PUZZLE_RATING, ...how };
  return (lesson) => {
    const table = NEEDS[lesson];
    if (table && !knows(table)) learn(table, workOut(table));
    return drill(lesson, kit);
  };
}
/** Answers a task to its end, each move as soon as the board takes it. */
export async function solveTask(page: Page, task: Task) {
  for (let stand = begin(task), over = false; !over;) {
    const said = task.kind === "pick" ? String(task.choices.findIndex((c) => !c.no)) : task.kind === "tap" ? way(task, stand)[0] : task.kind === "win" ? strongest(stand.fen)! : stand.rest[0];
    if (task.kind === "pick") await page.locator("main").getByText(task.choices[+said].say, { exact: true }).click();
    else if (task.kind === "tap") await tap(page, said);
    else { await page.locator(".board [data-grab]").first().waitFor(); await play(page, said); }
    const verdict = answer(task, stand, said);
    if (verdict.then) await page.locator(`.board:has([data-grab]) [data-square="${verdict.then.last!.slice(2, 4)}"][data-mark="to"]`).waitFor();
    [stand, over] = [verdict.then ?? verdict.stand, Boolean(verdict.done)];
  }
}
/** A wrong answer: one that the opponent punishes on the board, or one that is only told why. */
export async function missTask(page: Page, task: Task, answered?: boolean) {
  if (task.kind === "pick") return page.locator("main").getByText(task.choices.find((c) => c.no)!.say, { exact: true }).click();
  if (task.kind === "tap") return tap(page, ["a1", "h8", "a8", "h1", "d4", "e5"].find((s) => !task.squares.includes(s))!);
  const wrong = new Chess(task.fen, { skipValidation: true }).moves({ verbose: true }).filter((m) => !m.promotion).map((m) => ({ uci: m.lan, ...answer(task, begin(task), m.lan) })).find((v) => !v.right && (answered === undefined || Boolean(v.then) === answered))!;
  await play(page, wrong.uci);
}
export async function playLesson(page: Page, id: string, stopBefore = Infinity, from = 0) {
  for (const step of lessonById(id)!.steps.slice(from, stopBefore)) {
    if (step.kind !== "talk" && step.kind !== "demo") await solveTask(page, step);
    await button(page, /^Continue/);
  }
}
/** The small game of a lesson whose place is on the screen: all right, or a hint in every task. */
export async function playGame(page: Page, id: string, won = true) {
  const make = maker();
  await button(page, /^(Play the game|Play again|Once more)/);
  for (let more = true; more;) {
    const task = make(id);
    if (!won) await (task.kind === "pick" ? missTask(page, task) : button(page, "Hint"));
    await solveTask(page, task);
    const on = page.getByRole("button", { name: /^(Next|Continue)$/ });
    more = (await on.textContent()) === "Next";
    await on.click();
  }
}
/** A lesson that is open, at one of its steps. */
export const lessonAt = (id: string, step: number, name?: string, then?: (page: Page, task: Task) => Promise<unknown>): State => {
  const { kind } = lessonById(id)!.steps[step];
  const before = lessonsForTier(lessonById(id)!.tier).map((l) => l.id);
  return {
    name: `lesson-${name ?? kind}`,
    path: `/academy/${id}/`,
    seed: { ...(before.includes(tier0[0]) ? {} : { bossResults: BOSSES.map((b) => ({ ...boss, bossId: b.id, tier: b.tier })) }), lessonProgress: done(before.slice(0, before.indexOf(id))) },
    go: async (page) => { await playLesson(page, id, step); await then?.(page, lessonById(id)!.steps[step] as Task); },
  };
};
const place = (name: string, card?: object, go?: State["go"]): State => ({ name, path: `/academy/${tier0[2]}/`, seed: { lessonProgress: done(tier0.slice(0, 3)), ...(card ? { reviewState: [card] } : {}) }, go });

/** A player with some history, whose name is as long as the app allows. */
const LOCAL = { "rang-player-name": "Maximilian Fox", "rang-celeb-seeded": "1", "rang-seen-level": "99", "rang-seen-streak": DAY, "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true, queen: true, king: true }) };
const book = await loadPuzzles();
const daily = dailyPuzzle(book, PLAYER.profile[0].puzzleRating, DAY);
/** The day's puzzle may be one where every mistake is of the same kind; this one allows both. */
const slip = book.puzzles.find((p) => wrongTry(p, true) && wrongTry(p, false))!;
/** A player who has missed just this puzzle, and before there were cards: it waits in "Your mistakes". */
const missed = ({ id, theme, line }: Puzzle) => ({ seed: { profile: PLAYER.profile, puzzleAttempts: [{ puzzleId: id, theme, correct: false, attemptedMove: "a1a2", correctMove: line[0], ratingBefore: 742, ratingAfter: 742, xpAwarded: 0, attemptedAt: 1 }] }, local: LOCAL });
/** Pays with a token and gets number `at` of the capsules that are left. The prize then waits behind the show. */
export async function useToken(page: Page, at: number, left = 10) {
  await page.evaluate((number) => { crypto.getRandomValues = <T,>(into: T) => { (into as Uint32Array)[0] = number; return into; }; }, Math.floor(((at + 0.5) / left) * 2 ** 32));
  await page.getByRole("button", { name: "Use a token" }).click();
}

export const oneLine = OPENINGS.find((o) => o.lines.length === 1)!; // no branches, so every move is known in advance
/** Vera's trial of the first world, from its start: how many of the ten tasks to answer, and which of them wrongly. */
const inTrial = (name: string, count: number, wrong: (i: number) => boolean, end = false): State => ({ name, path: `/academy/boss/${BOSSES[0].id}/`, seed: { lessonProgress: done(tier0) }, local: LOCAL, go: async (page) => {
  await button(page, "Begin the trial");
  const make = maker({ short: true });
  for (const [i, lesson] of trial(tier0, die()).slice(0, count).entries()) {
    const task = make(lesson);
    if (!wrong(i)) await solveTask(page, task);
    else { await missTask(page, task); await page.getByText("Not this time").waitFor(); }
    if (i + 1 < count || end) await button(page, /Next task|Finish the trial/);
  }
} });
/** The day's training, to its end; the first task goes wrong. */
export async function train(page: Page, lessons: string[], rating = PLAYER.profile[0].puzzleRating) {
  const make = maker({ short: true, rating });
  for (const [i, lesson] of training(lessons).entries()) {
    const task = make(lesson);
    if (!i) await (task.kind === "pick" ? missTask(page, task) : button(page, "Hint"));
    await solveTask(page, task);
    await button(page, /^(Next|How did it go)/);
  }
}
const reviewed = (page: Page) => page.getByRole("button", { name: /First moment|Done/ }).waitFor({ timeout: 40_000 });
/** The position before the move of White's that the review asks about: "Move 19 of 24: Bd3?" */
const positionBefore = (status: string) => {
  const game = new Chess();
  for (const san of LOST_GAME.match(/[A-Za-z][\w+#=-]+/g)!.slice(0, (Number(status.match(/\d+/)![0]) - 1) * 2)) game.move(san);
  return game.fen();
};
const promote = async (page: Page) => {
  await button(page, /^Practice board/);
  for (const uci of ["a2a4", "b7b5", "a4b5", "a7a6", "b5a6", "h7h6", "a6a7", "h6h5", "a7b8"]) await play(page, uci);
};

const player = { seed: PLAYER, local: LOCAL };
/** The same player, who has taken these prizes out of the capsules. */
const rich = (ids: string[]) => ({ local: LOCAL, seed: { ...PLAYER, profile: [{ ...PLAYER.profile[0], owned: Object.fromEntries(ids.map((id) => [id, true])) }] } });

export const STATES: State[] = [
  { name: "welcome", path: "/", firstLaunch: true },
  { name: "home-new", path: "/" },
  { name: "home", path: "/", ...player },
  { name: "home-dawn", path: "/", ...player, time: "dawn" },
  { name: "home-dusk", path: "/", ...player, time: "dusk" },
  { name: "home-guests", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-friend": "chick", "rang-sky": "kite" } },
  { name: "new-hero", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true }) }, go: (p) => p.getByRole("dialog", { name: "A new hero" }).waitFor() },
  { name: "level-up", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-level": "1" }, go: (p) => p.getByRole("dialog", { name: /^Level/ }).waitFor() },
  { name: "gift", path: "/", seed: { ...PLAYER, rewardClaims: ["days-3", "days-7"].map(claim) }, local: LOCAL, go: (p) => p.getByRole("dialog", { name: "A gift for 20 days" }).waitFor() },
  { name: "streak", path: "/", seed: PLAYER, local: { ...LOCAL, "rang-seen-streak": "" }, go: (p) => p.getByRole("dialog", { name: /^A run of/ }).waitFor() },
  { name: "settings", path: "/", ...player, go: (p) => button(p, "Settings"), way: "switches to set, and a cross" },
  { name: "settings-erase", path: "/", ...player, way: "keep or erase", go: async (p) => { await button(p, "Settings"); await button(p, /^Reset/); } },
  ...(["Boards", "Pieces", "Heroes", "Titles", "Items"]).map((part): State => ({ name: `shop-${part.toLowerCase()}`, path: "/", ...player, go: async (p) => { await button(p, "Open shop"); await p.getByRole("radio", { name: part }).click(); await p.getByRole("dialog").getByRole("listitem").nth(1).getByRole("button").click(); } })),
  { name: "academy-new", path: "/academy/" },
  // Opens with the next lesson in view, above the tab bar.
  { name: "academy", path: "/academy/", ...player, go: async (p) => { await p.waitForFunction(() => document.querySelector(".stop .btn-gold")!.getBoundingClientRect().bottom < document.querySelector(".tabbar")!.getBoundingClientRect().top); } },
  { name: "academy-locked", path: "/academy/", ...player, go: async (p) => { if (await p.getByRole("button", { name: "World after this one" }).isVisible()) await button(p, "World after this one"); await p.locator("button.stop").first().click(); } },
  { name: "academy-chest", path: "/academy/", seed: { lessonProgress: done(tier0.slice(0, 4)) }, go: (p) => button(p, /^Chest/) },
  { name: "academy-trial", path: "/academy/", seed: { lessonProgress: done(tier0) } },
  { name: "academy-town", path: "/academy/", seed: { ...PLAYER, bossResults: [], lessonProgress: done(tier0), reviewState: tier0.map((id, i) => skill(id, [4, 3, 4, 2, 4, 3, 4, 3][i], 9 + i)) }, local: LOCAL },
  lessonAt("how-pieces-move", 0),
  lessonAt("coordinates", 1),
  lessonAt("captures", 3, "demo-over", (p) => p.locator(".hush").first().waitFor({ state: "detached" })),
  lessonAt("coordinates", 2),
  lessonAt("coordinates", 2, "tap-wrong", missTask),
  lessonAt("coordinates", 4),
  lessonAt("coordinates", 4, "pick-wrong", missTask),
  lessonAt("captures", 1),
  lessonAt("captures", 1, "right", solveTask),
  lessonAt("captures", 1, "wrong", missTask),
  lessonAt("how-pieces-move", 1, "first"),
  lessonAt("captures", 1, "hint", (p) => button(p, "Hint")),
  lessonAt("t3-king-activity", 3),
  lessonAt("t3-king-pawn", 2),
  // The tent after the last step, its small game, and what the game builds.
  { name: "camp-built", path: `/academy/${tier0[0]}/`, go: (p) => playLesson(p, tier0[0]) },
  place("game", undefined, (p) => button(p, "Play the game")),
  place("game-right", undefined, async (p) => { await button(p, "Play the game"); await solveTask(p, maker()(tier0[2])); }),
  place("hut-built", undefined, (p) => playGame(p, tier0[2])),
  place("game-rest", undefined, (p) => playGame(p, tier0[2], false)),
  place("house-dark", skill(tier0[2], 0, 0, 2)),
  place("tower", skill(tier0[2], 4, 30)),
  { name: "lesson-locked", path: `/academy/${tier1[2]}/` },
  { name: "lesson-nowhere", path: "/academy/", go: async (p) => { await p.goto(p.url() + "no-such-lesson/"); }, expect: /404/ },
  { name: "trial-locked", path: `/academy/boss/${BOSSES[1].id}/` },
  { name: "trial-early", path: `/academy/boss/${BOSSES[0].id}/` },
  { name: "trial-start", path: `/academy/boss/${BOSSES[0].id}/`, seed: { lessonProgress: done(tier0) } },
  inTrial("trial", 1, () => false),
  inTrial("trial-wrong", 1, () => true),
  inTrial("trial-passed", TRIAL.tasks, (i) => i < 2, true),
  inTrial("trial-failed", TRIAL.tasks, (i) => i < 5, true),
  { name: "training", path: "/training/", ...player, way: "three answers" },
  { name: "training-over", path: "/training/", ...player, way: "stop or go on, side by side", go: (p) => train(p, [tier1[0], tier0[3]]) },
  { name: "training-none", path: "/training/", seed: { lessonProgress: done(tier0.slice(0, 3)), reviewState: [skill(tier0[2], 2, 5)] } },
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
  { name: "puzzle-set", path: "/puzzles/?review=1", ...missed(daily), way: "stop or go on, side by side", go: async (p) => { await solve(p, daily.line); await button(p, "How did it go?"); await button(p, "Take the coins"); await p.getByRole("dialog").waitFor({ state: "hidden" }); } }, // the gift of the third day lies on top
  { name: "puzzles-none-due", path: "/puzzles/?review=1" },
  { name: "play-new", path: "/play/" },
  { name: "play", path: "/play/", ...player },
  { name: "match", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2500); } },
  { name: "match-help", path: "/play/", go: async (p) => { await startMatch(p); await button(p, "Hint"); } },
  { name: "match-hint", path: "/play/", go: async (p) => { await startMatch(p); await button(p, "Hint"); await button(p, "Help me"); await p.getByRole("button", { name: "Thanks" }).waitFor(); } },
  { name: "match-warning", path: "/play/", go: async (p) => { await startMatch(p); await giveAway(p); } },
  { name: "match-resign", path: "/play/", way: "keep playing or resign", go: async (p) => { await startMatch(p); await button(p, "Resign"); } },
  { name: "match-over", path: "/play/", go: async (p) => { await startMatch(p); await play(p, "e2e4"); await p.waitForTimeout(2000); await resign(p); await p.waitForTimeout(400); } },
  { name: "match-result", path: "/play/", ...player, go: async (p) => { await startMatch(p); await play(p, "e2e4"); await resign(p); await button(p, "Continue"); await p.getByRole("link", { name: "Look through the game" }).waitFor(); } },
  { name: "practice", path: "/play/", go: async (p) => { await button(p, /^Practice board/); for (const uci of ["f2f3", "e7e5", "g2g4", "d8h4"]) await play(p, uci); } },
  { name: "promotion", path: "/play/", go: promote },
  { name: "forbidden", path: "/play/", go: async (p) => { await button(p, /^Practice board/); for (const uci of ["e2e4", "e7e5", "d2d4", "f8b4"]) await play(p, uci); for (const s of ["a2", "a4"]) await tap(p, s); } },
  { name: "review", path: "/play/review/?id=3", ...player, go: reviewed },
  // The second of three: the king steps the wrong way, and the game is lost.
  { name: "review-moment", path: "/play/review/?id=3", ...player, go: async (p) => { await reviewed(p); await button(p, "First moment"); await button(p, "Show me"); await button(p, "Next moment"); } },
  { name: "review-wrong", path: "/play/review/?id=3", ...player, go: async (p) => {
    await reviewed(p);
    await button(p, "First moment");
    // Twice the move with the longest reason, so that the text is as long as it gets.
    const fen = positionBefore(await p.getByRole("status").first().innerText());
    const [worst] = new Chess(fen).moves({ verbose: true }).map((m) => ({ uci: m.lan, long: whyNot(fen, m.lan, [])?.text.length ?? 0 })).sort((a, b) => b.long - a.long);
    for (let i = 0; i < 2; i++) { await p.locator(".board:has([data-grab])").waitFor(); await play(p, worst.uci); await p.waitForTimeout(1500); }
  } },
  { name: "review-shown", path: "/play/review/?id=3", ...player, go: async (p) => { await reviewed(p); await button(p, "First moment"); await button(p, "Show me"); } },
  // The engine's file never arrives, so the review stays in its working state.
  { name: "review-working", path: "/play/review/?id=1", ...player, go: async (p) => { await p.route(/turbopack-worker/, () => {}); await p.reload(); await p.getByRole("progressbar").waitFor(); } },
  { name: "review-missing", path: "/play/review/?id=77" },
  { name: "capsules", path: "/capsules/", ...rich(["color-rose", "thing-sunflowers", "sky-kite", "friend-chick"]) },
  { name: "capsules-first", path: "/capsules/", seed: { lessonProgress: done([tier0[0]]) } },
  { name: "capsules-no-token", path: "/capsules/", go: (p) => button(p, "Next machine") },
  { name: "capsules-empty", path: "/capsules/", ...rich(MACHINES[0].prizes.map((x) => x.id)), go: (p) => button(p, "Previous machine") },
  { name: "capsules-all", path: "/capsules/", ...rich(PRIZES.map((x) => x.id)) },
  ...MACHINES[0].prizes.map(({ kind }, i): State => ({ name: `capsule-${kind}`, path: "/capsules/", ...player, go: async (p) => { await useToken(p, i); await p.getByRole("dialog").waitFor(); } })).filter((s, i, all) => all.findIndex((x) => x.name === s.name) === i),
  { name: "openings", path: "/openings/", ...player },
  { name: "opening", path: `/openings/${OPENINGS[0].id}/` },
  { name: "opening-wrong", path: `/openings/${OPENINGS[0].id}/`, go: (p) => play(p, "a2a3") },
  { name: "opening-recall", path: `/openings/${oneLine.id}/`, local: { "rang-openings-learned": JSON.stringify({ [oneLine.id]: true }) }, go: async (p) => { await p.locator(".board:has([data-grab])").waitFor(); await play(p, "a2a3"); await p.waitForTimeout(600); await play(p, "a2a3"); } },
  { name: "opening-done", path: `/openings/${oneLine.id}/`, go: (p) => finishOpening(p, oneLine) },
  { name: "profile-new", path: "/profile/" },
  { name: "profile", path: "/profile/", ...player },
  { name: "profile-matches", path: "/profile/", seed: { ...PLAYER, matches: Array.from({ length: 7 }, (_, i) => match(i + 1, "pip", "Pip the Pawn", "win")) }, local: LOCAL, go: (p) => p.getByText("Older matches").click() },
  { name: "profile-badge", path: "/profile/", ...player, go: (p) => button(p, /take 30 coins/) },
  { name: "about", path: "/about/", way: "a page to read, with a button at its end" },
  { name: "privacy", path: "/privacy/", way: "a page to read, with a button at its end" },
  { name: "licences", path: "/licences/", way: "a list to open, with a button at its end" },
  { name: "licences-open", path: "/licences/", way: "a text to read, with a button at its end", go: (p) => p.locator("summary").last().click() },
  { name: "offline", path: "/offline/" },
  { name: "unsaved", path: "/", expect: /blocked/, way: "the notice comes first and pushes the button down by its own height", go: async (p) => {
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
  await context.addInitScript(`globalThis.__name = (f) => f; Object.defineProperty(Math, "random", { get: ${die} })`); // tsx wraps named functions with that helper
  // The rivals think on a thread of their own. It rolls the same dice, so Pip plays the same match in every check.
  // Not `route.fetch()`: that one throws when the page closes meanwhile, and takes the whole check with it.
  await context.route("**/turbopack-worker-*.js", async (route) => route.fulfill({ contentType: "text/javascript", body: `Math.random = (${die})();\n${await (await fetch(route.request().url())).text()}` }));
  if (!state.firstLaunch) await returningPlayer(context);
  await context.clock.setFixedTime(new Date(`${DAY}T10:00:00`));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  return page;
}

/** Gives the page the state's player and walks to the state. */
export async function reach(page: Page, url: string, state: State) {
  if (state.seed || state.local) await page.goto(url);
  if (state.seed) await seed(page, state.seed);
  if (state.local) await page.evaluate((local) => Object.assign(localStorage, local), state.local);
  await page.goto(url + state.path, { waitUntil: "load" });
  await page.waitForTimeout(350);
  await state.go?.(page);
}

export { book, DAY, PLAYER, daily, done };
export type { Square };
