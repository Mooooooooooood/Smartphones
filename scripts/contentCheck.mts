/** Lessons as a whole, trials, achievement progress and the days of the streak calendar. `npm run test:content` */
import { ALL_LESSONS, BOSSES, lessonsForTier } from "../src/content/academy/index.ts";
import { TRIAL } from "../src/domain/training/practice.ts";
import { achievementViews } from "../src/content/achievements.ts";
import * as guides from "../src/content/guides.ts";
import { OPENINGS } from "../src/content/openings.ts";
import { OPPONENTS } from "../src/content/opponents.ts";
import { PIECE_UNLOCKS } from "../src/content/pieceUnlocks.ts";
import { THEME_INTROS, THEME_LABELS } from "../src/content/puzzles/index.ts";
import { SHOP_ITEMS } from "../src/content/shop.ts";
import { streakCalendar, isTodayActive } from "../src/domain/progression/streak.ts";
import { bossStatus, lessonStatus, nextRecommended, type AcademyState } from "../src/domain/academy/progression.ts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean) {
  if (cond) pass++;
  else { fail++; console.error("✗", name); }
}

// ---- Trials ----
ok("a trial for each world", BOSSES.length === 4 && BOSSES.every((b, i) => b.id === `tier-${i}` && b.tier === i));
ok("a trial has a task from every lesson of its world, and none more than twice", BOSSES.every((b) => lessonsForTier(b.tier).length <= TRIAL.tasks && lessonsForTier(b.tier).length * 2 >= TRIAL.tasks));

const won = (n: number, lessons: string[] = []): AcademyState => ({ completedLessonIds: Object.fromEntries(lessons.map((l) => [l, true])), bossCleared: Object.fromEntries(BOSSES.slice(0, n).map((b) => [b.id, true])) });
ok("whoever knows a world already takes its trial at once", BOSSES.every((b, i) => bossStatus(b.id, won(i)) === "ready"));
ok("a trial in a world that is still shut is shut, too", BOSSES.slice(1).every((b, i) => bossStatus(b.id, won(i)) === "locked"));
ok("a won trial leads on to the next world, lessons left out or not", BOSSES.slice(1).every((_, i) => nextRecommended(won(i + 1)).lesson?.id === lessonsForTier(i + 1)[0].id));
ok("the lessons left out stay open, every one, and come when nothing else is left", ALL_LESSONS.every((l) => lessonStatus(l, won(4)) === "available") && nextRecommended(won(4)).lesson?.id === ALL_LESSONS[0].id);
ok("who has done it all goes to the puzzles", nextRecommended(won(4, ALL_LESSONS.map((l) => l.id))).kind === "done");
ok("a newcomer is led from one lesson to the next, but may take any of the first world", lessonsForTier(0).every((l, i, all) => nextRecommended(won(0, all.slice(0, i).map((x) => x.id))).lesson?.id === l.id) && ALL_LESSONS.every((l) => lessonStatus(l, won(0)) === (l.tier ? "locked" : "available")));

// ---- Lessons: the right answer isn't always in the same place ----
const places = ALL_LESSONS.flatMap((l) => l.steps).flatMap((s) => (s.kind === "pick" ? [s.choices.findIndex((c) => !c.no)] : []));
const counts = [0, 1, 2].map((i) => places.filter((x) => x === i).length);
ok(`first, second and third answer are right at times, and none in more than half of the questions (got ${counts.join("/")})`, counts.every((c) => c > 0 && c <= places.length / 2));

// ---- Achievements progress ----
const emptyState: AcademyState = { completedLessonIds: {}, bossCleared: {} };
const noneStats = { wins: 0, solved: 0, streak: 0, accGames: 0, accPct: 0, academy: emptyState };
const winStats = { ...noneStats, wins: 1 };

const noneViews = achievementViews(noneStats);
const winViews = achievementViews(winStats);
ok("fresh profile unlocks nothing", noneViews.every((a) => !a.unlocked));
ok("first-win unlocks after one win", winViews.find((a) => a.id === "first-win")?.unlocked === true);
ok(
  "puzzle-master shows partial progress (3/10)",
  (() => {
    const v = achievementViews({ ...noneStats, solved: 3 }).find((a) => a.id === "puzzle-master");
    return v?.current === 3 && v?.target === 10 && !v?.unlocked;
  })(),
);
ok(
  "trial champion unlocks when tier-0 boss cleared",
  achievementViews({ ...noneStats, academy: { completedLessonIds: {}, bossCleared: { "tier-0": true } } })
    .find((a) => a.id === "first-trial")?.unlocked === true,
);
const texts = JSON.stringify([guides, OPENINGS, OPPONENTS, PIECE_UNLOCKS, THEME_INTROS, THEME_LABELS, SHOP_ITEMS, ALL_LESSONS, BOSSES, noneViews]);
ok(`players read of pieces, never of "men" (${texts.match(/.{0,30}\bm[ae]n\b.{0,30}/)?.[0] ?? "nothing found"})`, !/\bm[ae]n\b/i.test(texts));
ok("every achievement has name + description", noneViews.every((a) => a.name.length > 0 && a.description.length > 0));

// ---- Streak calendar ----
const cal = streakCalendar("2026-06-12", 3, "2026-06-12", 7);
ok("calendar returns the requested number of days", cal.length === 7);
ok("today is the last cell and marked today", cal[cal.length - 1].isToday && cal[cal.length - 1].date === "2026-06-12");
ok("today is active when in the streak window", cal[cal.length - 1].active === true);
ok("streak of 3 lights exactly 3 days", cal.filter((d) => d.active).length === 3);
ok("the 11th + 10th are active, 9th is not", (() => {
  const map = Object.fromEntries(cal.map((d) => [d.date, d.active]));
  return map["2026-06-11"] === true && map["2026-06-10"] === true && map["2026-06-09"] === false;
})());
ok("no active days when streak is 0", streakCalendar("2026-06-12", 0, "2026-06-12", 7).every((d) => !d.active));
ok("isTodayActive true when lastActive is today", isTodayActive("2026-06-12", "2026-06-12") === true);
ok("isTodayActive false when lastActive is earlier", isTodayActive("2026-06-11", "2026-06-12") === false);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All content checks passed");
