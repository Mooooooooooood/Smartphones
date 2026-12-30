/**
 * What comes back, and when (src/domain/training/srs.ts): missed puzzles and learned skills.
 * Run: npm run test:review
 */
import { BOX_DAYS, dueIds, isDue, newCard, nextDue, review, STAGES, stageOf } from "../src/domain/training/srs.ts";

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

// What a skill looks like on the map.
ok("a finished lesson is a camp", stageOf(true, undefined) === 1 && stageOf(false, undefined) === 0);
ok("hut, house, tower", [0, 1, 2, 3, 4].map((box) => stageOf(true, { id: "", box, dueAt: 0 })).join() === "2,2,3,3,4" && STAGES[4] === "Tower");
ok("a building never falls", stageOf(true, { id: "", box: 0, dueAt: 0, best: 4 }) === 4 && review({ id: "", box: 4, dueAt: 0 }, false, at(1)).best === 4);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All review checks passed");
