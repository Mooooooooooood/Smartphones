/**
 * The puzzle rating: tiers, how fast it moves, and what a climb feels like for a beginner after 30 days and for
 * somebody who solves everything. Run: npm run test:ladder
 */
import { readFileSync } from "node:fs";
import { ratingTier, climbSet, RATING_TIERS } from "../src/domain/training/ladder.ts";
import { DEFAULT_PUZZLE_RATING, nextRating, provisionalK } from "../src/domain/progression/rating.ts";
import { loadPuzzles } from "../src/content/puzzles/index.ts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean, got?: unknown) {
  if (cond) pass++;
  else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`); }
}

// ---- Tiers ----
ok("400 → Novice", ratingTier(400).title === "Novice");
ok("700 → Apprentice", ratingTier(700).title === "Apprentice");
ok("1250 → Expert", ratingTier(1250).title === "Expert");
ok("2000 → the top tier", ratingTier(2000).title === RATING_TIERS.at(-1)!.title);
ok("no tier carries a title that chess awards", RATING_TIERS.every((t) => !/master$/i.test(t.title)), RATING_TIERS.map((t) => t.title));
ok("top tier has no next + full progress", ratingTier(2000).nextMin === null && ratingTier(2000).progress === 1);
ok("progress within a tier is 0..1", (() => { const t = ratingTier(750); return t.progress > 0 && t.progress < 1 && t.nextTitle === "Adept"; })());
ok("toNext counts points to the next tier", ratingTier(800).toNext === 100); // 900 - 800
ok("tiers are strictly ascending", RATING_TIERS.every((t, i) => i === 0 || t.min > RATING_TIERS[i - 1].min));

// ---- Calibrating K ----
ok("K is large while provisional (<15)", provisionalK(5) === 48);
ok("K settles mid (15–39)", provisionalK(20) === 32);
ok("K stabilises (40+)", provisionalK(60) === 24);

// ---- The climb, played by the app's own rules ----
const { puzzles } = await loadPuzzles();
/** Plays sets of ten. `chance` says how often a puzzle of this rating comes out right at the first try. */
function climb(chance: (puzzleRating: number) => number, puzzlesInAll: number, seed = 1) {
  let rating = DEFAULT_PUZZLE_RATING, state = seed, right = 0;
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const attempted: Record<string, true> = {};
  const tiers: Record<string, number> = {};
  let n = 0, again = 0;
  while (n < puzzlesInAll) {
    for (const p of climbSet(puzzles, rating, attempted)) {
      if (attempted[p.id]) again++;
      const solved = random() < chance(p.rating);
      rating = nextRating(rating, p.rating, solved, provisionalK(n));
      attempted[p.id] = true;
      if (solved) right++;
      tiers[ratingTier(rating).title] ??= ++n;
      n = Math.max(n, Object.keys(attempted).length);
    }
  }
  return { rating, attempted, tiers, again, right: right / n };
}
{
  const first = climbSet(puzzles, 400, {});
  ok("a newcomer starts with the easiest ones, none twice", first.length === 10 && new Set(first).size === 10 && first.every((p) => p.rating <= 340) && first[0].rating === Math.min(...puzzles.map((p) => p.rating)), first.map((p) => p.rating));
  const taps = [...readFileSync("ios/App/Tests/PlayTests.swift", "utf8").split("func firstPuzzle(")[1].split('wait("Solved")')[0].matchAll(/tap\("(..)"\)/g)].map((m) => m[1]).join("");
  ok("the iPhone test taps the answer of the first one", taps === first[0].line[0], [taps, first[0].line[0]]);
  const set = climbSet(puzzles, 1200, {});
  ok("a set starts gently, has its hardest near the end and ends easily", set[0].rating < set[7].rating && set[9].rating < set[7].rating && Math.abs(set[7].rating - 1130) < 20, set.map((p) => p.rating));
  const tried = Object.fromEntries(first.map((p) => [p.id, true]));
  ok("what was tried doesn't come again", climbSet(puzzles, 400, tried).every((p) => !tried[p.id]));
  const few = puzzles.slice(0, 12);
  ok("a theme that is used up starts again", climbSet(few, 400, Object.fromEntries(few.map((p) => [p.id, true]))).length === 10);
  const easy = puzzles.filter((p) => p.rating >= 400 && p.rating < 460).slice(0, 30);
  const long = Object.fromEntries([...easy].reverse().map((p) => [p.id, true])); // the first one was tried first
  const back = climbSet([...easy, ...puzzles.filter((p) => p.rating > 1000)], 620, long);
  ok("when nothing new fits, what fits comes back, longest unseen first", back.map((p) => p.id).join() === easy.slice(0, 10).map((p) => p.id).join(), back.map((p) => p.rating));

  const best = climb(() => 1, 1000);
  console.log(`somebody who solves everything: ${JSON.stringify(best.tiers)} puzzles to each tier, ${best.rating} after 1,000`);
  ok("every tier can be reached", RATING_TIERS.every((t) => best.tiers[t.title] !== undefined), best.tiers);

  // Ten minutes a day are about ten puzzles when no lesson is played, so this is the most that can be used up.
  for (const [who, strength] of [["a slow start", 300], ["an average one", 700], ["a quick one", 1100]] as const) {
    const p = climb((r) => 1 / (1 + 10 ** ((r - strength) / 400)), 300);
    const next = climbSet(puzzles, p.rating, p.attempted);
    const off = Math.max(...next.map((q, i) => Math.abs(q.rating - Math.max(100, p.rating + [-300, -280, -250, -220, -200, -170, -140, -70, -220, -300][i]))));
    console.log(`${who}: day 30, rating ${p.rating}, ${Math.round(p.right * 100)} % right, the next set ${next.map((q) => q.rating).join(" ")}`);
    ok(`${who}: on day 30 there are ten new ones, each as hard as it should be`, p.again === 0 && next.every((q) => !p.attempted[q.id]) && off <= 100, off);
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All ladder checks passed");
