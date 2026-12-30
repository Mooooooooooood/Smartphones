/**
 * Thirty days, ten minutes a day, for a beginner who does what the app puts first: tasks that are due, the puzzle of the
 * day, old mistakes, the next lesson or trial, and puzzles at their level for the rest. Every single day has to bring
 * something never seen before. Lessons, puzzles, spacing and order are the app's own; only the player is made up.
 *
 * Run: npm run test:day30
 */
import { ALL_LESSONS, BOSSES, lessonsForTier } from "../src/content/academy/index.ts";
import { loadPuzzles } from "../src/content/puzzles/index.ts";
import { nextRecommended } from "../src/domain/academy/progression.ts";
import { DEFAULT_PUZZLE_RATING, nextRating, provisionalK } from "../src/domain/progression/rating.ts";
import { dailyPuzzle } from "../src/domain/training/dailyPuzzle.ts";
import { climbSet } from "../src/domain/training/ladder.ts";
import { training, TRIAL } from "../src/domain/training/practice.ts";
import { dueIds, dueSkills, newCard, review, SKILL, stageOf, STAGES, type ReviewCard } from "../src/domain/training/srs.ts";

let fail = 0;
let pass = 0;
const ok = (name: string, cond: boolean, got?: unknown) => {
  if (cond) return pass++;
  fail++;
  console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`);
};

const MINUTES = 10;
/** Seconds, guessed: for a lesson with its small game, a trial, a task and a puzzle. Whoever is quick runs out of new things first. */
const PACE = {
  quick: { lesson: 100, trial: 90, task: 6, puzzle: 12 },
  steady: { lesson: 240, trial: 240, task: 15, puzzle: 35 },
};
const book = await loadPuzzles();

function play(pace: keyof typeof PACE, strength: number, days: number, seed = 5) {
  const takes = PACE[pace];
  let state = seed;
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const lucky = (rating: number) => random() < 1 / (1 + 10 ** ((rating - strength) / 400));
  const cards: Record<string, ReviewCard> = {};
  const tried: string[] = [];
  const attempted: Record<string, true> = {};
  const solved: Record<string, true> = {};
  const academy = { completedLessonIds: {} as Record<string, boolean>, bossCleared: {} as Record<string, boolean> };
  let rating = DEFAULT_PUZZLE_RATING;
  const climb = () => climbSet(book.puzzles, rating, Object.fromEntries(tried.toReversed().map((id) => [id, true])));
  const log: { lessons: number; puzzles: number; daily: boolean; right: number; tried: number; climbed: boolean[] }[] = [];

  for (let day = 0; day < days; day++) {
    const now = new Date(2027, 0, 1 + day, 18).getTime();
    const date = `2027-${String(new Date(now).getMonth() + 1).padStart(2, "0")}-${String(new Date(now).getDate()).padStart(2, "0")}`;
    const today = { lessons: 0, puzzles: 0, daily: false, right: 0, tried: 0, climbed: [] as boolean[] };
    let left = MINUTES * 60;
    const attempt = (p: (typeof book.puzzles)[number], climbing = false) => {
      const right = lucky(p.rating);
      const fresh = !attempted[p.id];
      if (fresh) rating = nextRating(rating, p.rating, right, provisionalK(Object.keys(attempted).length));
      attempted[p.id] = true;
      tried.push(p.id);
      if (right) solved[p.id] = true;
      if (!right || cards[p.id]) cards[p.id] = review(cards[p.id] ?? newCard(p.id, now), right, now);
      left -= takes.puzzle;
      today.tried++;
      today.right += Number(right);
      if (climbing) today.climbed.push(right);
      return fresh;
    };

    const due = training(dueSkills(cards, now));
    for (const id of new Set(due)) cards[SKILL + id] = review(cards[SKILL + id], random() < 0.8, now);
    left -= due.length * takes.task;
    today.daily = attempt(dailyPuzzle(book, rating, date));
    for (const id of dueIds(cards, attempted, solved, now).slice(0, 10)) if (left > 0) attempt(book.find(id)!);

    // Half of what is left goes to the Academy, the rest to the climb.
    for (const end = left / 2; left > end; ) {
      const next = nextRecommended(academy);
      if (next.lesson) {
        academy.completedLessonIds[next.lesson.id] = true;
        cards[SKILL + next.lesson.id] = newCard(SKILL + next.lesson.id, now);
        left -= takes.lesson;
        today.lessons++;
      } else if (next.boss) {
        let right = 0;
        for (let i = 0; i < TRIAL.tasks; i++) right += Number(random() < 0.85);
        if (right >= TRIAL.pass) academy.bossCleared[next.boss.id] = true;
        left -= takes.trial;
        today.lessons++;
      } else break;
    }
    while (left > 0) {
      for (const p of climb()) if (left > 0) today.puzzles += Number(attempt(p, true));
    }
    log.push(today);
  }
  const towers = ALL_LESSONS.map((l) => stageOf(Boolean(academy.completedLessonIds[l.id]), cards[SKILL + l.id]));
  const next = climb();
  return { log, rating, towers, puzzles: Object.keys(attempted).length, next, fresh: next.filter((p) => !attempted[p.id]).length };
}

ok("thirty lessons and four trials", ALL_LESSONS.length === 30 && BOSSES.length === 4 && BOSSES.every((b) => lessonsForTier(b.tier).length >= 7));
for (const pace of ["quick", "steady"] as const) for (const strength of [400, 700, 1000]) {
  const who = `${pace}, strength ${strength}`;
  const { log, rating, towers, puzzles, next, fresh } = play(pace, strength, 30);
  const last = log.findLastIndex((d) => d.lessons > 0) + 1;
  const count = STAGES.slice(1).map((name, i) => `${towers.filter((t) => t === i + 1).length} ${name.toLowerCase()}`).join(", ");
  console.log(`${who}: last lesson or trial on day ${last}; ${puzzles} puzzles in 30 days, rating ${rating}; day 30: ${log[29].puzzles} new puzzles, ${Math.round((100 * log[29].right) / log[29].tried)} % right; buildings: ${count}`);
  // Ten players of this strength, because one alone may just be lucky.
  const logs = Array.from({ length: 10 }, (_, i) => play(pace, strength, 28, 100 + i).log);
  const byWeek = (tries: (d: (typeof log)[number]) => [right: number, tried: number]) => [0, 7, 14, 21].map((from) => { const days = logs.flatMap((l) => l.slice(from, from + 7)).map(tries); return Math.round((100 * days.reduce((n, d) => n + d[0], 0)) / days.reduce((n, d) => n + d[1], 0)); });
  const [weeks, climbs] = [byWeek((d) => [d.right, d.tried]), byWeek((d) => [d.climbed.filter(Boolean).length, d.climbed.length])];
  // Old mistakes bring the rest down: this player never learns from one.
  console.log(`  right at the first try, week by week: ${climbs.join(", ")} % in the climb; with old mistakes and the puzzle of the day ${weeks.join(", ")} %`);
  ok(`${who}: more right than wrong in every week`, weeks.every((w) => w > 50), weeks);
  ok(`${who}: about eight in ten in the climb, or better`, climbs.every((w) => w >= 72), climbs);
  const empty = log.flatMap((d, i) => (d.lessons || d.puzzles >= 5 ? [] : [i + 1]));
  ok(`${who}: every day brings a new lesson or at least five new puzzles`, !empty.length, empty);
  ok(`${who}: the puzzle of the day is new on every day`, log.every((d) => d.daily), log.flatMap((d, i) => (d.daily ? [] : [i + 1])));
  ok(`${who}: after day 30 the next ten puzzles are new and suit the player`, fresh === 10 && next.every((p) => p.rating <= Math.max(550, rating + 80)), next.map((p) => p.rating));
  ok(`${who}: buildings still have room to grow`, towers.some((t) => t < STAGES.length - 1));
}
// How long it lasts: until a day comes without anything new.
const long = play("quick", 1000, 400);
const dry = long.log.findIndex((d) => !d.lessons && d.puzzles < 5);
console.log(`the quickest of them finds nothing new from day ${dry < 0 ? "400 on (not reached)" : dry + 1} on, after ${long.puzzles} puzzles`);
ok("new puzzles last at least a hundred days", dry < 0 || dry >= 100, dry);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
console.log("✓ Day 30 still has something new");
