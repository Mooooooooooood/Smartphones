/**
 * What a player goes through with the game over several days: the first minutes, a missed puzzle that comes back, a camp
 * that grows into a house, a trial that opens the next world, an opening learned, a whole match with help, a match and a
 * lesson that are closed in the middle, the capsules that all this opens, and every way that the notes for Apple's reviewer describe.
 * Each in a browser of its own, with the calendar moved on, and every promise on the screen compared with what is stored.
 *
 *   npm run build:static && npm run check:journey [-- <part of a journey's name>]
 */
import { readFileSync } from "node:fs";
import type { BrowserContextOptions, Locator, Page } from "playwright";
import { BOSSES, lessonById, lessonsForTier } from "@/content/academy";
import { MACHINES } from "@/content/capsules";
import { WORLDS } from "@/content/academy/worlds";
import { OPENINGS } from "@/content/openings";
import { HANDMADE, type Puzzle } from "@/content/puzzles";
import { DEFAULT_PUZZLE_RATING } from "@/domain/progression/rating";
import { searchBestMove } from "@/domain/chess/search";
import { climbSet } from "@/domain/training/ladder";
import { trial, TRIAL } from "@/domain/training/practice";
import { SKILL, type ReviewCard } from "@/domain/training/srs";
import { launch, serveOut, stored } from "./browser.mts";
import { Chess } from "chess.js";
import { book, die, giveAway, maker, match as aMatch, missTask, newPage, oneLine, play, playGame, playLesson, playLine, reach, resign, solve, solveTask, startMatch, useToken, wrongTry, done as finished, type State } from "./uiStates.mts";

let passed = 0, failed = 0;
function check(what: string, ok: boolean, seen: unknown = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${ok ? "" : `\n      ${JSON.stringify(seen).slice(0, 700)}`}`);
}

const server = await serveOut();
const browser = await launch();
const only = process.argv[2] ?? "";
async function journey(name: string, state: Omit<State, "name">, run: (page: Page) => Promise<void>, options: BrowserContextOptions = {}) {
  if (!name.includes(only)) return;
  const page = await newPage(browser, { name, ...state }, options);
  const errors: string[] = [], away: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => { if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) away.push(r.url()); });
  try {
    await reach(page, server.url, { name, ...state });
    await run(page);
  } catch (e) {
    check(`${name}: steps ran`, false, [String(e).split("\n").slice(0, 3), page.url(), await page.locator("main").innerText().catch(() => "nothing")]);
  }
  check(`${name}: the page never broke, and asked no other address for anything`, !errors.length && !away.length, [errors, away]);
  await page.context().close();
}

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first().click();
const says = (page: Page) => page.locator("main").innerText();
const saved = async (page: Page) => {
  const { tables, local } = await stored(page);
  const me = tables.profile[0] as { xp: number; coins: number; puzzleRating: number; playRating: number; consumables: Record<string, number> };
  return { me, tables, local, cards: Object.fromEntries((tables.reviewState as unknown as ReviewCard[]).map((c) => [c.id, c])) };
};
/** Ten in the morning of another day in December 2026 or January 2027, with the page opened anew. */
async function wakeUp(page: Page, day: string, path = "/") {
  await page.clock.setFixedTime(new Date(`${day}T10:00:00`));
  await page.goto(server.url + path);
  await page.locator("main .waiting").waitFor({ state: "detached" });
}
const midnight = (day: string) => new Date(`${day}T00:00:00`).getTime();

/* ---------- the first minutes ---------- */

/** Counts in the page what a newcomer reads and does: every line that ever stood there, even those for VoiceOver alone, taps, and moves of two taps. Only the sentence that says where every piece stands is left out: whoever can see looks at the board. */
const stopwatch = () => {
  const said = new Set<string>(), did = { taps: 0, moves: 0, scrolled: 0 };
  const read = () => { for (const el of document.querySelectorAll<HTMLElement>("main, dialog[open]")) for (const line of el.innerText.split("\n")) if (/[a-z]/i.test(line) && !/^White: .* Black: /.test(line)) said.add(line.trim()); };
  addEventListener("DOMContentLoaded", () => new MutationObserver(read).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["open"] }));
  addEventListener("click", (e) => { if ((e.target as Element).closest("[data-square]")) did.moves += 0.5; else did.taps++; }, true);
  addEventListener("scroll", () => { did.scrolled = Math.max(did.scrolled, scrollY); });
  Object.assign(window, { counted: () => ({ ...did, words: [...said].join(" ").split(/\s+/).length }) });
};
async function firstMinutes(page: Page, width: number) {
  await page.addInitScript(stopwatch);
  await page.reload();
  const from = Date.now();
  await page.getByRole("textbox", { name: "Hero name" }).fill("Nadia");
  await button(page, "Start my first lesson");
  await playLesson(page, "how-pieces-move");
  await page.getByRole("heading", { name: "Camp built" }).waitFor();
  await page.getByRole("link", { name: "Your first puzzle" }).click();
  const [first] = climbSet(book.puzzles, DEFAULT_PUZZLE_RATING, {});
  await solve(page, first.line);
  await page.getByText("Solved", { exact: true }).waitFor();
  const screen = (Date.now() - from) / 1000;
  const { words, taps, moves, scrolled } = await page.evaluate(() => (window as unknown as { counted: () => { words: number; taps: number; moves: number; scrolled: number } }).counted());
  const seconds = Math.round((words / 200) * 60 + taps + moves * 3 + 3 + screen);
  console.log(`      ${width} px: ${words} words, ${taps} taps, ${moves} moves, ${Math.round(screen)} s of the page's own; about ${seconds} s in all`);
  check(`${width} px: from the first start to a solved puzzle in under three minutes (200 words a minute, 1 s a tap, 3 s a move or a name)`, words > 60 && moves >= 7 && seconds < 180, { words, taps, moves, seconds });
  // On a screen as low as 568 px the last button lies half below the edge, so there one has to scroll.
  if (width > 320) check(`${width} px: the next button was always in view`, !scrolled, scrolled);
}

/** Closing the app and opening it again, in the middle of a lesson. */
async function halfALesson(page: Page) {
  const [lesson, second] = lessonsForTier(0);
  const step = (n: number, of = lesson) => page.getByRole("img", { name: `Step ${n} of ${of.steps.length}` });
  await playLesson(page, lesson.id, 3);
  await step(4).waitFor();
  await page.reload();
  await step(4).waitFor();
  check("a lesson that was closed goes on at its step", (await step(1).count()) === 0, await says(page));
  await playLesson(page, lesson.id, Infinity, 3);
  await page.getByRole("heading", { name: "Camp built" }).waitFor();
  const { me, tables } = await saved(page);
  check("and pays once", me.xp === lesson.xpReward && tables.lessonProgress.length === 1, me);
  await page.goto(`${server.url}/academy/${second.id}/`);
  await step(1, second).waitFor();
  await page.goto(`${server.url}/academy/${lesson.id}/`);
  await page.getByRole("heading", { name: "Camp" }).waitFor();
  check("the finished one shows its place again, not its last step", (await page.locator(".lamps").count()) === 0);
}

/** The same in the middle of a match: on the player's turn, on the rival's, and while the coach speaks. */
async function halfAMatch(page: Page) {
  const pieces = () => page.locator(".board [data-piece]").evaluateAll((all) => all.map((el) => `${(el as HTMLElement).dataset.at}${(el as HTMLElement).dataset.piece}`).sort().join());
  const mine = () => page.locator(".board:has([data-grab])").waitFor();
  const position = (pgn: string) => { const game = new Chess(); game.loadPgn(pgn); return game.board().flat().flatMap((p) => p ? `${p.square}${p.color}${p.type.toUpperCase()}` : []).sort().join(); };
  /** The database writes within milliseconds, but a check can close the page faster than any finger closes an app. */
  const isStored = async (board: string) => {
    for (let i = 0; i < 100; i++) {
      const match = (await stored(page)).tables.kv.find((row) => row.key === "activeMatch") as { value: { pgn: string } } | undefined;
      if ((match ? position(match.value.pgn) : "") === board) return;
      await page.waitForTimeout(40);
    }
  };
  const reopened = async () => { await isStored(await pieces()); await page.goto(server.url); await page.goto(`${server.url}/play/`); await page.locator(".board").waitFor(); };
  const count = async () => ((await pieces()).match(/,/g)?.length ?? -1) + 1;
  await page.getByRole("radio", { name: /^Black/ }).click();
  await page.getByRole("radio", { name: /^Bramble/ }).click();
  await button(page, /^Play /);
  await mine();
  const before = await pieces();
  await reopened();
  await mine();
  check("a match that was closed goes on: same position, same rival, same colour", (await pieces()) === before && (await page.getByRole("heading", { name: "Bramble" }).count()) === 1 && /Your move/.test(await says(page)), await says(page));
  await play(page, "e7e5");
  await reopened();
  await mine();
  const answered = await pieces();
  check("closed while the rival was thinking: it answers after all", answered !== before && /e5/.test(answered), answered);
  await button(page, "Leave the match");
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await isStored("");
  await page.goto(`${server.url}/play/`);
  await startMatch(page);
  check("a match that was left is over", (await count()) === 32, await pieces());
  await giveAway(page);
  await reopened();
  await page.getByRole("button", { name: "Take it back" }).waitFor();
  const slipped = await pieces();
  await button(page, "Take it back");
  check("closed while Bea was speaking: she says it again, and the move can be taken back", (await pieces()) !== slipped, slipped);
  await reopened();
  await mine();
  await button(page, "Hint");
  await page.getByRole("button", { name: "Thanks" }).waitFor();
  check("help that was asked for once is still counted afterwards", (await page.getByRole("dialog", { name: "Play with help?" }).count()) === 0);
  await resign(page);
  await button(page, "Continue");
  await page.getByRole("link", { name: "Look through the game" }).waitFor();
  await page.goto(`${server.url}/play/`);
  await page.getByRole("button", { name: /^Play / }).waitFor();
  check("a finished match is stored once, and the next visit starts a new one", (await saved(page)).tables.matches.length === 1 && !(await page.locator(".board").count()), (await saved(page)).tables.matches);
}

/* ---------- a set of ten, and what was missed in it ---------- */

async function puzzles(page: Page) {
  const set = climbSet(book.puzzles, DEFAULT_PUZZLE_RATING, {});
  const next = () => button(page, /^(Next puzzle|How did it go)/);
  const marked = (mark: string) => page.locator(`.board [data-mark="${mark}"]`).evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.square));
  const miss = async (p: Puzzle) => {
    await page.locator(".board:has([data-grab])").waitFor();
    const quiet = wrongTry(p, false);
    await play(page, quiet ?? wrongTry(p, true)!);
    if (!quiet) await button(page, "Take it back");
    await page.waitForTimeout(500); // the piece slides back
  };

  await solve(page, set[0].line);
  await page.getByText("Solved", { exact: true }).waitFor();
  const first = await saved(page);
  check("a first puzzle raises the rating and pays: 5 coins, and 15 for the day's quest", first.me.puzzleRating > DEFAULT_PUZZLE_RATING && first.me.coins === 20 && first.me.xp > 0 && !Object.keys(first.cards).length, first.me);
  await next();

  await miss(set[1]);
  const [reason, one] = [await says(page), await saved(page)];
  check("a wrong move gets a reason, and nothing lights up yet", !(await marked("hint")).length && /Not that one/.test(reason) && reason.length > 60, reason);
  check("it costs rating once, and the puzzle has a card for tomorrow", one.me.puzzleRating < first.me.puzzleRating && one.cards[set[1].id]?.dueAt === midnight("2026-12-30"), one.cards);
  await miss(set[1]);
  check("the second one lights the right piece", (await marked("hint")).join() === set[1].line[0].slice(0, 2) && !(await marked("ring")).length, await marked("hint"));
  await miss(set[1]);
  check("the third one shows the way", (await marked("ring")).join() === set[1].line[0].slice(2, 4), await marked("ring"));
  await solve(page, set[1].line);
  await page.getByText("Solved", { exact: true }).waitFor();
  const two = await saved(page);
  check("solved after all: XP and coins, but no rating", two.me.puzzleRating === one.me.puzzleRating && two.me.coins === first.me.coins + 5 && two.me.xp > first.me.xp, two.me);
  check("the note says what the miss has cost", (await says(page)).includes(`strength ${one.me.puzzleRating - first.me.puzzleRating}`), await says(page));
  await next();

  await button(page, /^Hint/);
  await solve(page, set[2].line);
  await page.getByText("Solved", { exact: true }).waitFor();
  const three = await saved(page);
  check("a hint is used up, raises nothing, and the puzzle comes back as well", three.me.consumables["consumable-hint"] === 2 && three.me.puzzleRating === two.me.puzzleRating && Object.keys(three.cards).length === 2, three.me);
  await next();
  for (const p of set.slice(3)) { await solve(page, p.line); await next(); }
  check("the end of the set says how it went", /8 of 10 at first sight/.test(await says(page)) && /comes back tomorrow/.test(await says(page)), await says(page));
  await page.getByRole("link", { name: "Stop here" }).click();
  await page.getByText("The next one comes back tomorrow.").waitFor();

  await wakeUp(page, "2026-12-30", "/puzzles/");
  await page.getByRole("link", { name: /^Your mistakes/ }).filter({ hasText: "2 waiting" }).click();
  for (const p of [set[1], set[2]]) { await solve(page, p.line); await next(); }
  const later = await saved(page);
  check("the next day both are back, and once right they rest for three days", /2 of 2 at first sight/.test(await says(page)) && [set[1], set[2]].every((p) => later.cards[p.id].dueAt === midnight("2027-01-02")), later.cards);
  await page.goto(`${server.url}/puzzles/?review=1`);
  await page.getByRole("heading", { name: "Nothing waiting" }).waitFor();
}
/** Two that wait: one is left out, the other solved. */
async function skipping(page: Page) {
  await button(page, /^Skip/);
  await solve(page, HANDMADE[1].line);
  await button(page, "How did it go?");
  const { me, cards } = await saved(page);
  check("the button names as many as still wait", (await page.getByRole("button", { name: "One more", exact: true }).count()) === 1, await says(page));
  check("a puzzle left out costs a skip, makes no card, and nobody says that it comes back tomorrow", me.consumables["consumable-skip"] === 2 && !cards[HANDMADE[0].id] && /1 of 2 at first sight/.test(await says(page)) && !/tomorrow|not one miss/i.test(await says(page)), [me.consumables, cards, await says(page)]);
}

/* ---------- from the first lesson to a house ---------- */

async function building(page: Page) {
  const [lesson, second] = lessonsForTier(0);
  const id = SKILL + lesson.id;
  await page.getByRole("link", { name: lesson.title }).first().click();
  await playLesson(page, lesson.id);
  await page.getByRole("heading", { name: "Camp built" }).waitFor();
  const camp = await saved(page);
  check("a lesson pays its XP and 10 coins, and 10 for the day's quest", camp.me.xp === lesson.xpReward && camp.me.coins === 20 && !camp.cards[id], camp.me);
  await playGame(page, lesson.id);
  await page.getByRole("heading", { name: "Hut built" }).waitFor();
  check("its small game makes the camp a hut and says when to come back", /Win again tomorrow\. 2 wins make it a house/.test(await says(page)) && (await saved(page)).cards[id].dueAt === midnight("2026-12-30"), await says(page));

  /** The day's training: two tasks of the one skill. */
  const train = async (day: string, clean: boolean) => {
    await wakeUp(page, day);
    await page.getByRole("link", { name: /^Today's training/ }).click();
    const make = maker({ short: true });
    for (const last of [false, true]) {
      const task = make(lesson.id);
      if (!clean && !last) await missTask(page, task);
      await solveTask(page, task);
      await button(page, last ? "How did it go?" : "Next");
    }
    return says(page);
  };
  check("the next day it asks for the skill again; right twice, and it rests three days", /2 of 2 at first sight/.test(await train("2026-12-30", true)) && (await saved(page)).cards[id].dueAt === midnight("2027-01-02"));
  check("the second time it is a house", /Now a house/.test(await train("2027-01-02", true)), await says(page));
  const { coins } = (await saved(page)).me;
  await page.getByRole("dialog", { name: "A gift for 3 days" }).getByRole("button", { name: "Take the coins" }).click();
  await page.waitForTimeout(300);
  const { me } = await saved(page);
  check("the third day played brings a gift of 30 coins, and two days off in a row have cost nothing", me.coins === coins + 30 && me.streak === 3, [coins, me]);
  const fallen = await train("2027-01-09", false);
  const card = (await saved(page)).cards[id];
  check("six days off end the run, not the days played", (await saved(page)).me.streak === 1 && (await saved(page)).tables.dailyTraining.length === 4);
  check("a miss brings it back tomorrow, and the house stays a house", card.box === 0 && card.best === 2 && /back tomorrow/.test(fallen) && !/Now a/.test(fallen), [fallen, card]);
  await page.goto(`${server.url}/training/`);
  await page.getByRole("heading", { name: "All windows are lit" }).waitFor();
  check("then it leads on to the next lesson", (await page.getByRole("link", { name: new RegExp(second.title) }).count()) === 1, await says(page));
}

/* ---------- Vera's trial ---------- */

async function examination(page: Page) {
  const [boss, lessons] = [BOSSES[0], lessonsForTier(0).map((l) => l.id)];
  const make = maker({ short: true });
  const take = async (misses: number) => {
    const order = trial(lessons, die());
    for (const [i, lesson] of order.entries()) {
      const task = make(lesson);
      if (i >= misses) await solveTask(page, task);
      else { await missTask(page, task); await page.getByText("Not this time").waitFor(); }
      await button(page, /Next task|Finish the trial/);
    }
    return [...new Set(order.slice(0, misses))];
  };
  await button(page, "Begin the trial");
  const missed = await take(TRIAL.tasks - TRIAL.pass + 1);
  await page.getByRole("heading", { name: "Not yet" }).waitFor();
  const shown = await page.locator("main li a").allInnerTexts();
  check("seven of ten isn't enough, and the lessons to look at again are named", shown.join() === missed.map((l) => lessonById(l)!.title).join(), [shown, missed]);
  check("a trial that didn't work out costs nothing and pays nothing", (await saved(page)).tables.profile.length === 0 || (await saved(page)).me.coins === 0, (await saved(page)).tables.profile);
  await button(page, "Try again");
  await take(TRIAL.tasks - TRIAL.pass);
  await page.getByRole("heading", { name: "Trial passed" }).waitFor();
  const { me, tables } = await saved(page);
  check("eight of ten passes: 50 coins, 10 for the day's quest and the XP it promised", me.coins === 60 && me.xp === boss.xpReward && tables.bossResults[0].passed === true, me);
  await page.getByRole("dialog", { name: "A new hero" }).getByRole("button", { name: "Play as this hero" }).click();
  await page.getByRole("dialog", { name: /^Level 2/ }).getByRole("button", { name: "Onward" }).click();
  check("it also brings a new hero, who is put on, and a new level", (await stored(page)).local["rang-player-piece"] === "queen", (await stored(page)).local);
  await page.getByRole("link", { name: `Enter ${WORLDS[1].name}` }).click();
  await page.getByRole("link", { name: lessonsForTier(1)[0].title }).first().click();
  await page.locator(".board, .talk-figures").first().waitFor();
  check("and the next world is open", page.url().includes(lessonsForTier(1)[0].id) && !/Not open yet/.test(await says(page)), await says(page));
}

/* ---------- an opening ---------- */

async function opening(page: Page) {
  await playLine(page, oneLine, "That is the line");
  await button(page, "Now from memory");
  await page.locator(".board:has([data-grab])").waitFor();
  await play(page, "a2a3");
  await page.waitForTimeout(500);
  const wrong = await says(page);
  check("a move that isn't in the line gets a reason", /Not the plan here/.test(wrong) && wrong.length > 80, wrong);
  await playLine(page, oneLine, "Line complete");
  check("with a slip it isn't learned yet, and pays nothing", /Once without a slip/.test(await says(page)) && !(await stored(page)).local["rang-openings-learned"] && !(await saved(page)).tables.profile.length, await says(page));
  await button(page, "Once more");
  await playLine(page, oneLine, "Line complete");
  const { me, local } = await saved(page);
  check("without one it is, for 40 coins", /Not one wrong move/.test(await says(page)) && me.coins === 40 && local["rang-openings-learned"].includes(oneLine.id), [me, local["rang-openings-learned"]]);
}
/** The rival can go two ways. */
const fork = OPENINGS.find((o) => o.id === "caro-kann")!;
async function twoLines(page: Page) {
  const line = (n: number, end: string) => playLine(page, { ...fork, lines: [fork.lines[n]] }, end);
  const learned = async () => fork.id in JSON.parse((await stored(page)).local["rang-openings-learned"] ?? "{}");
  await line(0, "That is the line");
  await button(page, "Now from memory");
  await line(0, "Line complete");
  check("one line of two: the opening isn't learned yet", !(await learned()) && !(await saved(page)).tables.profile.length && /another way/.test(await says(page)), await says(page));
  await page.reload();
  check("the second one is shown before it is asked, also after a break", /Follow the lights/.test(await page.getByText("Follow the lights.").waitFor().then(() => says(page))));
  await line(1, "That is the line");
  await button(page, "Now from memory");
  await line(1, "Line complete");
  check("with both it is, for 40 coins", (await learned()) && (await saved(page)).me.coins === 40, await says(page));
  for (const n of [0, 1]) {
    await button(page, "Play another line");
    await line(n, "Line complete");
  }
  check("another line is never the one just played", true);
}

/* ---------- a whole match, to checkmate ---------- */

async function match(page: Page) {
  const board = (sel: string) => page.locator(`.board ${sel}`);
  await startMatch(page);
  await button(page, "Hint");
  await page.getByRole("dialog", { name: "Play with help?" }).getByRole("button", { name: "Help me" }).click();
  await page.getByRole("button", { name: "Thanks" }).waitFor();
  check("a hint says what its move is for", (await says(page)).includes("Knight from b1 to c3\nFrom c3 it reaches 5 squares, from b1 only 2."), await says(page));
  check("the first hint names its price, then lights a piece and a square", (await board('[data-mark="hint"]').count()) === 1 && (await board('[data-mark="ring"]').count()) === 1);
  const game = new Chess();
  while (!game.isGameOver() && game.history().length < 160) {
    const { uci } = searchBestMove(game.fen(), { maxDepth: 3, nodeBudget: 60_000 })!;
    await page.locator(".board:has([data-grab])").waitFor();
    await play(page, uci);
    game.move(uci);
    if (game.isGameOver()) break;
    // The rival's answer is wherever the marks of the last move have gone. The coach may say something first.
    const reply = async () => {
      const [from, to] = await Promise.all(["from", "to"].map((mark) => board(`[data-mark="${mark}"]`).first().getAttribute("data-square", { timeout: 200 }).catch(() => "")));
      return game.moves({ verbose: true }).find((m) => m.from === from && m.to === to);
    };
    let answer = await reply();
    for (let i = 0; !answer && i < 100; i++) {
      if (await page.getByRole("button", { name: "Play on" }).isVisible()) await button(page, "Play on");
      await page.waitForTimeout(80);
      answer = await reply();
    }
    if (!answer) throw new Error(`No answer to ${uci} in ${game.fen()}`);
    game.move(answer);
  }
  check(`a whole match ends in checkmate, after ${Math.ceil(game.history().length / 2)} moves`, game.isCheckmate() && game.turn() === "b", game.fen());
  await button(page, "Continue");
  await page.getByText("You had help, so your strength stays.").waitFor();
  await page.getByRole("link", { name: "Look through the game" }).click();
  await page.getByText(/^Good moves: you \d+ of \d+, Pip \d+ of \d+\./).waitFor({ timeout: 40_000 });
  const { me, tables } = await saved(page);
  const [row] = tables.matches as { result: string; ratingBefore: number; ratingAfter: number; sans: string[] }[];
  check("a win with help pays XP and coins, 20 more for the day's quest, and raises no strength", row.result === "win" && row.ratingAfter === row.ratingBefore && me.playRating === row.ratingBefore && me.coins === 35 && me.xp === 18, [me, row]);
  check("and every move of it is stored", row.sans.join() === game.history().join(), row.sans);
}

/* ---------- the capsules ---------- */

/** What the machine's sign says. */
const sign = async (page: Page) => (await page.getByRole("list", { name: "Your chances" }).getByRole("img").evaluateAll((all) => all.map((img) => img.getAttribute("aria-label")))).join(", ");
const prize = (page: Page) => page.getByRole("dialog").getByRole("heading").innerText();
/** From the token to the prize, in milliseconds. Taken in the page, where the calendar stands still, but events carry the real time. */
async function show(page: Page, at: number, left: number, skipAfter?: number) {
  await page.evaluate(() => {
    let from = 0;
    addEventListener("click", (e) => { from = e.timeStamp; }, { capture: true, once: true });
    const watch = new MutationObserver(() => {
      if (!document.querySelector("dialog[open]")) return;
      watch.disconnect();
      Object.assign(window, { took: new Event("won").timeStamp - from });
    });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  });
  await useToken(page, at, left);
  if (skipAfter !== undefined) { await page.waitForTimeout(skipAfter); await button(page, "Show the prize"); }
  await page.getByRole("dialog").waitFor();
  return Math.round(await page.evaluate(() => (window as unknown as { took: number }).took));
}
async function capsules(page: Page) {
  const [meadow] = MACHINES;
  await page.getByRole("link", { name: "Capsule machine, 1 token" }).click();
  await page.getByRole("heading", { name: meadow.label }).waitFor();
  check("the sign tells the chances", (await sign(page)) === "Pawn: 5 in 10, Knight: 3 in 10, Rook: 1 in 10, Queen: 1 in 10", await sign(page));
  const names = await page.getByRole("list", { name: "What is inside" }).getByRole("listitem").allInnerTexts();
  check("and every prize is named before a token is spent", meadow.prizes.every((p, i) => names[i]?.includes(p.label)) && names.length === 10, names);
  const { me } = await saved(page);

  await useToken(page, 9); // the hare, in the queen's capsule
  await page.waitForTimeout(400);
  await page.close(); // in the middle of the show
  const again = await page.context().newPage();
  await again.goto(`${server.url}/capsules/`);
  await again.getByRole("heading", { name: meadow.label }).waitFor();
  const after = await saved(again);
  check("whoever closes the app in the middle of the show has the prize", "friend-hare" in (after.me as unknown as { owned: object }).owned && (await sign(again)) === "Pawn: 5 in 9, Knight: 3 in 9, Rook: 1 in 9", [after.me, await sign(again)]);
  check("a capsule costs no coins, and brings neither XP nor a day played", after.me.coins === (me?.coins ?? 0) && after.me.xp === (me?.xp ?? 0) && !after.tables.dailyTraining.length, after.me);
  check("without a token the way leads to the next one, and nothing is for sale", (await again.getByRole("button", { name: "Use a token" }).count()) === 0 && (await again.locator("main .btn-gold").innerText()) === "Lesson: Square names" && !/coin|buy/i.test(await says(again)), await says(again));

  await again.getByRole("button", { name: /^Hare/ }).click();
  await again.getByRole("link", { name: "Leave the machine" }).click();
  await again.locator(".home-view .friend").waitFor();
  check("a friend that was chosen stands at the lake, also tomorrow", await wakeUp(again, "2026-12-30").then(() => again.locator(".home-view .friend").count()) === 1);
}
/** Four tokens and more: how long each capsule keeps you waiting, and that a tap ends it. */
async function shows(page: Page, calm: boolean) {
  // Always the last capsule that is left: queen, rook, then knights and pawns.
  const [most, least] = calm ? [900, 0] : [3300, 1700];
  const taken: [string, number][] = [];
  for (const [at, left] of [[9, 10], [8, 9], [7, 8], [0, 7]]) {
    const ms = await show(page, at, left);
    taken.push([await prize(page), ms]);
    await page.getByRole("dialog").getByRole("button").first().click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
  }
  check(`${calm ? "Reduce Motion: " : ""}from the token to the prize it takes ${taken.map(([, ms]) => (ms / 1000).toFixed(1)).join(", ")} s`, taken.map(([what]) => what).join() === "Hare,Daisy,Chick,Daisy Picker" && taken.every(([, ms]) => ms < most && ms > least), taken);
  if (calm) return;
  const quick = await show(page, 0, 6, 350);
  check(`a tap shows the prize at once (${quick} ms after the token)`, quick < 1100, quick);
}

/* ---------- what Apple's reviewer is told ---------- */

/** Goes every way of the review notes once. What a note names has to be there, and what is looked for has to stand in the note. */
async function reviewNotes(page: Page) {
  const notes = readFileSync("docs/store/LISTING.md", "utf8").split("## Review notes")[1].split("\n## ")[0].match(/^\d\. .+$/gm)!;
  const tab = (name: string) => page.locator(".tabbar").getByRole("link", { name }).click();
  const there = async (...all: Locator[]) => { for (const one of all) await one.first().waitFor(); return true; };
  const lessons = lessonsForTier(0);
  const WAYS: [names: string[], go: () => Promise<boolean>][] = [
    [["Welcome", "Skip"], async () => { await button(page, "Skip"); await page.locator(".tabbar").waitFor(); return true; }],
    [["Academy", "Vera's trial", "ten tasks", "eight right"], async () => {
      await tab("Academy");
      return TRIAL.tasks === 10 && TRIAL.pass === 8 && there(...lessons.map((l) => page.getByRole("link", { name: l.title })), page.getByRole("link", { name: /^Vera's trial/ }));
    }],
    [["Openings", "Academy"], async () => {
      await page.getByRole("link", { name: "Openings" }).click();
      return there(...OPENINGS.map((o) => page.getByRole("link", { name: o.name })));
    }],
    [["Puzzles", "Climb", "set of ten", "single move", "puzzle of the day"], async () => {
      await tab("Puzzles");
      await there(page.getByRole("link", { name: /^Puzzle of the day/ }));
      await page.getByRole("link", { name: /^Climb/ }).first().click();
      await page.getByRole("img", { name: "Puzzle 1 of 10" }).waitFor();
      return climbSet(book.puzzles, DEFAULT_PUZZLE_RATING, {}).slice(0, 3).every((p) => p.line.length === 1);
    }],
    [["Play", "Hint", "Resign", "Look through the game"], async () => {
      await button(page, "Leave the puzzles").catch(() => page.getByRole("link", { name: "Leave the puzzles" }).click());
      await tab("Play");
      await startMatch(page);
      await button(page, "Hint");
      await page.getByRole("dialog").getByRole("button", { name: "Help me" }).click();
      await page.getByRole("button", { name: "Thanks" }).click();
      await resign(page);
      await button(page, "Continue");
      await page.getByRole("link", { name: "Look through the game" }).click();
      await page.waitForURL(/review/);
      return true;
    }],
    [["Shop", "coins at the top", "pieces, boards, colours, titles", "hints and skips"], async () => {
      await page.goto(server.url);
      await button(page, "Open shop");
      return there(...["Boards", "Pieces", "Heroes", "Titles", "Items"].map((name) => page.getByRole("radio", { name })));
    }],
    [["Capsule machine", "Home", "first lesson", "first token"], async () => {
      await page.goto(server.url);
      await page.getByRole("link", { name: /^(Start|Continue)/ }).waitFor();
      const before = await page.getByRole("link", { name: /^Capsule machine/ }).count();
      await page.goto(`${server.url}/academy/${lessons[0].id}/`);
      await playLesson(page, lessons[0].id);
      await page.getByRole("heading", { name: "Camp built" }).waitFor();
      for (let i = 0; i < 100 && !(await saved(page)).tables.lessonProgress.length; i++) await page.waitForTimeout(40); // no finger leaves as fast as a check
      await page.goto(server.url);
      await page.getByRole("link", { name: "Capsule machine, 1 token" }).click();
      return !before && there(page.getByRole("button", { name: "Use a token" }), page.getByRole("list", { name: "Your chances" }));
    }],
    [["Settings", "Home", "sounds", "vibration", "letters", "export and import", "privacy policy", "reset"], async () => {
      await page.goto(server.url);
      await button(page, "Settings");
      const at = page.getByRole("dialog", { name: "Settings" });
      return there(...["Sounds", "Vibration"].map((name) => at.getByRole("switch", { name })), at.getByRole("radiogroup", { name: "Letters" }), ...["Export", "Import", /^Reset/].map((name) => at.getByRole("button", { name })), at.getByRole("link", { name: "Privacy" }));
    }],
  ];
  check("review notes: as many ways as are walked here", notes.length === WAYS.length, notes);
  for (const [i, [names, go]] of WAYS.entries()) {
    const missing = names.filter((n) => !notes[i]?.toLowerCase().includes(n.toLowerCase()));
    const went = await go().catch((e) => String(e).slice(0, 400));
    check(`review notes, way ${i + 1}: ${names[0]}`, went === true && !missing.length, [went, missing, notes[i]]);
  }
}

/* ---------- the test for the iPhone, line by line ---------- */

const swift = readFileSync("ios/App/Tests/PlayTests.swift", "utf8");
const linesOf = (name: string) => swift.match(new RegExp(`func ${name}\\(.*\\)(?: throws)? \\{\\n([^]*?)\\n {4}\\}\\n`))![1].split("\n").map((l) => l.trim());
/** Asked to show something, Safari on an iPhone takes the strip behind its own bar for visible: 83 points on the smallest one, measured in the Simulator. */
const safari = () => {
  const plain = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (how) {
    if (typeof how !== "object" || how.block !== "nearest") return plain.call(this, how);
    const { top, bottom } = this.getBoundingClientRect(), low = bottom - innerHeight - 83;
    if (low > 0) scrollBy(0, Math.min(low, top));
  };
};
/** Macs with Xcode are scarce, so a button that has another name now must be missed here and not there. Reads the few forms of a line that PlayTests.swift uses, and refuses any other. */
async function walk(page: Page, lines: string[], names: Record<string, string> = {}): Promise<void> {
  const word = (w: string) => /^"(.*)"$/.exec(w)?.[1] ?? names[w];
  const see = (text: string) => page.getByText(text, { exact: true }).or(page.getByRole("img", { name: text, exact: true })).first().waitFor({ timeout: 30_000 });
  const tap = (square: string) => page.getByRole("button", { name: new RegExp(`^${square},`) }).first().click();
  const turn = page.getByText(/^(Your move|You are in check)$/); // Pip opens with a check now and then
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/ \/\/ .*$/, ""), loop = /^for \((\w+), (\w+)\) in \[(.*)\] \{(?: (.*) \})?$/.exec(line);
    if (loop) {
      const end = loop[4] ? i : lines.indexOf("}", i);
      for (const [, a, b] of loop[3].matchAll(/\("(\w+)", "(\w+)"\)/g)) await walk(page, loop[4] ? [loop[4]] : lines.slice(i + 1, end), { [loop[1]]: a, [loop[2]]: b });
      i = end;
      continue;
    }
    const [, name, inside] = /^([\w.]+)\((.*)\)$/.exec(line) ?? [], [one, two = "", three] = (inside ?? "").split(", ");
    const role = two.slice(1) as "link" | "button", labels = [...line.matchAll(/label (?:==|CONTAINS) '([^']+)'/g)].map((m) => m[1]);
    if (name === "press") {
      const it = page.getByRole(role, { name: three ? new RegExp(three.startsWith("begins") ? `^${word(one)}` : `${word(one)}$`) : word(one), exact: !three }).first();
      // The finger scrolls where it wants to, but what an answer leads to has to come into view by itself.
      const low = await it.evaluate((el) => new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(el.closest(".note") ? Math.round(el.getBoundingClientRect().bottom - innerHeight) : 0)))));
      if (low > 0) throw new Error(`${one} lies ${low} px below the window`);
      await it.click();
    }
    else if (name === "wait" && !one.startsWith("for:")) await see(word(one));
    else if (name === "tap") await tap(word(one));
    else if (name === "open" || name === "openInSafari") await button(page, "Skip");
    else if (name === "app.launch") await page.goto(server.url);
    else if (name === "lessonOne" || name === "firstPuzzle") await walk(page, linesOf(name), { way: one ? word(one.replace("by: ", "")) : "Climb" });
    else if (name === "giveUp") { await resign(page); await button(page, "Continue"); }
    else if (name === "myTurn") await turn.first().waitFor();
    else if (name === "move") {
      await turn.first().waitFor();
      for (const square of [one, two]) await tap(word(square));
      const bea = page.getByRole("button", { name: "Play on" });
      if (await bea.or(turn).first().waitFor().then(() => bea.isVisible())) await bea.click();
    } else if (/^let \w+ = page\./.test(line) && labels.length) await page.getByRole(/page\.(link|button)s/.exec(line)![1] as "link", { name: new RegExp(labels.join("|")) }).first().waitFor({ timeout: 60_000 });
    else if (/staticTexts\["/.test(line)) await see(/staticTexts\["([^"]+)"\]/.exec(line)![1]);
    else if (!/^$|^\/\/|^(try look|opened|picture|turned|keep|wait|silence|XCTAssert\w+|XCUIDevice\S+|app\.\w+)\(/.test(line)) throw new Error(`a line of PlayTests.swift that this check can't read: ${line}`);
  }
}

/* ---------- what is shut or used up ---------- */

async function shut(page: Page) {
  const says = async (what: string | RegExp) => page.getByText(what).first().waitFor({ timeout: 5000 }).then(() => true, () => false);
  await button(page, /^Chest with/);
  check("the chest says when it opens", await says(/^This chest holds \d+ XP\. It opens after \d lessons\.$/));
  for (const [i, { name }] of WORLDS.slice(1).entries()) {
    await button(page, "World after this one");
    await page.getByRole("heading", { name }).first().waitFor();
    check(`${name} is shut, and says how many trials lead there and which one is next`, await says(i ? `${i + 1} trials lead here. The next one waits in ${WORLDS[0].name}.` : `The way here leads through Vera's trial in ${WORLDS[0].name}.`));
  }
  await page.goto(server.url + "/puzzles/?climb=1");
  await button(page, /^Hint/);
  check("without hints the player hears that help comes by itself", await says("No hints left") && await says(/After two misses the right piece lights up/));
  await button(page, /^Skip/);
  check("without skips, too", await says("No skips left"));
}

/* ---------- the profile ---------- */

/** Matches older than the last five can be looked through too, and a title can be put away again. */
async function lookingBack(page: Page) {
  const games = page.locator('a[href^="/play/review"]');
  await games.first().waitFor();
  const few = await games.count();
  await page.getByText("Older matches").click();
  await games.nth(6).waitFor();
  check("the profile shows five matches, and all seven when asked", few === 5 && (await games.count()) === 7, [few, await games.count()]);
  check("a bought title stands under the name", (await says(page)).includes("Gambiteer"));
  check("a badge whose coins were taken is still earned", (await page.getByRole("button", { name: "Tactics Fan, earned" }).count()) === 1);
  await button(page, /Open shop/);
  await page.getByRole("radio", { name: "Titles" }).click();
  await button(page, /^The Strategist/);
  check("a price that is out of reach says how far", (await page.getByRole("dialog").getByRole("button", { name: "80 coins to go" }).count()) === 1);
  await button(page, /^Your rank/);
  await button(page, "Use it");
  await button(page, "Close");
  check("the title is put away and the rank is back", !(await says(page)).includes("Gambiteer") && /Knight Initiate|Pawn Recruit/.test(await says(page)), await says(page));
  await games.nth(6).click();
  await page.locator("[data-square]").first().waitFor();
  check("the oldest match opens in the review", page.url().includes("id=1"), page.url());
}

const started = Date.now();
await Promise.all([
  journey("puzzles", { path: "/puzzles/?climb=1" }, puzzles),
  journey("a puzzle left out", { path: "/puzzles/?review=1", seed: { puzzleAttempts: HANDMADE.slice(0, 2).map((p, i) => ({ puzzleId: p.id, theme: p.theme, correct: false, attemptedMove: "a1a2", correctMove: p.line[0], ratingBefore: 400, ratingAfter: 390, xpAwarded: 0, attemptedAt: 2 - i })) } }, skipping),
  journey("an opening with two lines", { path: `/openings/${fork.id}/` }, twoLines),
  ...["testFirstVisit", "testOffline", "testAudit"].map((test) => journey(`${test} on the iPhone`, { path: "/", firstLaunch: true }, async (page) => {
    await walk(page, linesOf(test));
    if (test === "testFirstVisit") for (const next of ["testBroughtBack", "testImport"]) await walk(page, linesOf(next));
    check(`${test}: every button, word and square is where PlayTests.swift looks for it`, true);
  }, { viewport: { width: 375, height: 667 } })), // the smallest iPhone
  // What Safari leaves of it, and the same way in the app with the largest letters.
  ...[[547, "100%"], [667, "200%"]].map(([height, letters]) => journey(`testWebsite in a window of ${height} points, letters at ${letters}`, { path: "/", firstLaunch: true }, async (page) => {
    await page.addInitScript(safari);
    await page.addInitScript((size) => addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = size; }), letters as string);
    await page.reload();
    await walk(page, linesOf("testWebsite"));
    await page.goto(server.url);
    await walk(page, linesOf("testWebsiteOffline").filter((l) => l !== "openInSafari()")); // the welcome comes only once
    check(`${height} points, letters at ${letters}: whatever an answer leads to comes into view by itself`, true);
  }, { viewport: { width: 375, height: height as number } })),
  journey("the review notes", { path: "/", firstLaunch: true }, reviewNotes),
  journey("a building", { path: "/academy/" }, building),
  // By somebody who knows the rules and has not done a single lesson.
  journey("the trial", { path: "/academy/" }, async (page) => { await page.getByRole("link", { name: /^Vera's trial/ }).click(); await examination(page); }),
  journey("an opening", { path: `/openings/${oneLine.id}/` }, opening),
  journey("a match", { path: "/play/" }, match),
  ...[[390, 844], [320, 568]].map(([width, height]) => journey(`the first minutes at ${width} px`, { path: "/", firstLaunch: true }, (page) => firstMinutes(page, width), { viewport: { width, height } })),
  journey("half a lesson", { path: `/academy/${lessonsForTier(0)[0].id}/` }, halfALesson),
  journey("half a match", { path: "/play/" }, halfAMatch),
  journey("what is shut or used up", { path: "/academy/", seed: { profile: [{ id: "me", xp: 0, coins: 0, streak: 0, lastActiveDate: null, puzzleRating: 400, bestPuzzleRating: 400, playRating: 400, owned: {}, consumables: { "consumable-hint": 0, "consumable-skip": 0 }, updatedAt: 1 }] } }, shut),
  journey("looking back", { path: "/profile/", local: { "rang-player-title": "gambiteer" }, seed: { profile: [{ id: "me", xp: 0, coins: 0, streak: 0, lastActiveDate: null, puzzleRating: 400, bestPuzzleRating: 400, playRating: 400, owned: { "title-gambiteer": true }, consumables: {}, updatedAt: 1 }], rewardClaims: [{ id: "ach-tactics-fan", xpAwarded: 0, claimedAt: 1 }], matches: Array.from({ length: 7 }, (_, i) => aMatch(i + 1, "pip", "Pip the Pawn", "win")) } }, lookingBack),
  journey("the capsules", { path: "/", seed: { lessonProgress: finished([lessonsForTier(0)[0].id]) } }, capsules),
  ...[false, true].map((calm) => journey(`the show${calm ? ", calm" : ""}`, { path: "/capsules/", seed: { lessonProgress: finished(lessonsForTier(0).map((l) => l.id)) } }, (page) => shows(page, calm), { reducedMotion: calm ? "reduce" : "no-preference" })),
]);
await browser.close();
server.close();
console.log(`\n${failed ? "FAILED" : "PASSED"}  ${passed} passed, ${failed} failed in ${Math.round((Date.now() - started) / 1000)} s`);
process.exit(failed ? 1 : 0);
