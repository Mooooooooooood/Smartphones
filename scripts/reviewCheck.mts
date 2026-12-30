/**
 * What comes back, and when (src/domain/training/srs.ts): missed puzzles and learned skills.
 * Run: npm run test:review
 */
import { TIERS } from "../src/content/academy/index.ts";
import { inARow, toWin, training, trial, TRIAL } from "../src/domain/training/practice.ts";
import { BOX_DAYS, dayOf, dueIds, isDue, newCard, nextDue, review, SKILL, STAGES, stageOf, toGrow } from "../src/domain/training/srs.ts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean, got?: unknown) {
  if (cond) pass++;
  else { fail++; console.error("✗", name, got === undefined ? "" : `(got: ${JSON.stringify(got)})`); }
}
const at = (day: number, hour = 12) => new Date(2026, 9, day, hour).getTime(); // the clocks change on 25 October in Europe

// A miss late in the evening is back the next morning, not 24 hours later.
const missed = review(newCard("p"), false, at(24, 23));
ok("a miss goes into the first box", missed.box === 0);
ok("it isn't due the same evening", !isDue(missed, at(24, 23) + 3_000_000));
ok("it is due the next morning", isDue(missed, at(25, 0)) && isDue(missed, at(25, 7)));

// Solved cleanly each time: 3, 7, 21 and 60 days.
let card = missed;
let day = 25;
for (const [i, days] of BOX_DAYS.slice(1).entries()) {
  card = review(card, true, at(day, 20));
  ok(`clean solve ${i + 1} moves it to box ${i + 1}`, card.box === i + 1);
  ok(`it rests ${days} days`, !isDue(card, at(day + days - 1, 23)) && isDue(card, at(day + days, 1)), new Date(card.dueAt).toString());
  day += days;
}
ok("the intervals are 1, 3, 7, 21 and 60 days", BOX_DAYS.join() === "1,3,7,21,60");
ok("the last box is the end", review(card, true, at(day)).box === BOX_DAYS.length - 1);
ok("a miss starts again from the first box", review(card, false, at(day)).box === 0 && isDue(review(card, false, at(day)), at(day + 1, 6)));
ok("practising ahead of time changes nothing", review(missed, true, at(24, 23)) === missed);
ok("but a miss ahead of time counts", review(card, false, at(day - 30)).box === 0);
ok("a new skill is due after a day", newCard("skill:x", at(3)).box === 0 && isDue(newCard("skill:x", at(3)), at(4, 5)) && !isDue(newCard("skill:x", at(3)), at(3, 23)));

// Puzzles missed in older versions have no card yet.
const cards = { b: { id: "b", box: 2, dueAt: at(9) }, c: { id: "c", box: 1, dueAt: at(1) }, "skill:forks": { id: "skill:forks", box: 0, dueAt: at(1) } };
ok("due: overdue cards first, then old misses without one", dueIds(cards, { a: true, b: true, s: true }, { s: true }, at(5)).join() === "c,a", dueIds(cards, { a: true, b: true, s: true }, { s: true }, at(5)));
ok("skills have a queue of their own", dueIds(cards, {}, {}, at(5), "skill:").join() === "skill:forks");
ok("a solved puzzle with a due card comes back too", dueIds({ s: { id: "s", box: 1, dueAt: at(2) } }, { s: true }, { s: true }, at(5)).join() === "s");
ok("it can say when the next one is due", nextDue(cards, at(5)) === at(9) && nextDue({}, at(5)) === null);
ok("for skills on their own", nextDue(cards, at(5), SKILL) === null && nextDue(cards, at(0), SKILL) === at(1));

// What a skill looks like on the map.
ok("a finished lesson is a camp", stageOf(true, undefined) === 1 && stageOf(false, undefined) === 0);
ok("hut, house, tower", [0, 1, 2, 3, 4].map((box) => stageOf(true, { id: "", box, dueAt: 0 })).join() === "2,2,3,3,4" && STAGES[4] === "Tower");
ok("a building never falls", stageOf(true, { id: "", box: 0, dueAt: 0, best: 4 }) === 4 && review({ id: "", box: 4, dueAt: 0 }, false, at(1)).best === 4);

// The promise on the lesson's page: so many reviews without a miss, and it grows. Played through from every state.
for (const card of [0, 1, 2, 3].flatMap((box) => [undefined, 2, 3].map((best) => ({ id: "", box, dueAt: 0, ...(best && best > box ? { best } : {}) })))) {
  const before = stageOf(true, card);
  let [now, wins] = [card, 0];
  while (stageOf(true, now) === before) [now, wins] = [review(now, true, now.dueAt), wins + 1];
  ok(`box ${card.box}, best ${"best" in card ? card.best : card.box}: grows after ${wins}`, toGrow(before, card) === wins, toGrow(before, card));
}
ok("a tower is the highest", toGrow(4, { id: "", box: 0, dueAt: 0, best: 4 }) === 0);

// When something comes back, in words.
const said = [[5, 4, 23], [9, 4, 12], [26, 24, 1], [29, 4, 12]].map(([then, day, hour]) => dayOf(at(then, 0), at(day, hour)));
ok("tomorrow, a weekday, a date", said.join() === "tomorrow,on Friday,on Monday,on 29 October", said);

// How long one sits at it.
ok("right ones in a row are counted from the last miss", [[], [true, true], [true, true, false], [false, true, true, true]].map(inARow).join() === "0,2,0,3");
ok("three in a row, or one whole ending", toWin({ kind: "win", ask: "", fen: "" }) === 1 && toWin({ kind: "win", only: true, ask: "", fen: "" }) === 3 && toWin({ kind: "trail", stars: [], ask: "", fen: "" }) === 3);
ok("training: two tasks each for the five skills that waited longest, all of them once before the second round", training([..."abcdefg"]).join("") === "abcdeabcde" && training(["a"]).join("") === "aa");
for (const { title, lessons } of TIERS) {
  const ids = lessons.map((l) => l.id);
  const trials = Array.from({ length: 200 }, () => trial(ids, Math.random));
  const times = (order: string[]) => ids.map((id) => order.filter((o) => o === id).length);
  ok(`${title}: a trial asks ${TRIAL.tasks} things, from every lesson once or twice`, trials.every((t) => t.length === TRIAL.tasks && times(t).every((n) => n === 1 || n === 2)));
  ok(`${title}: no two trials in the same order`, new Set(trials.map(String)).size > 190);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All review checks passed");
