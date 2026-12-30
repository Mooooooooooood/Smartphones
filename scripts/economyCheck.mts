/**
 * The shop, what can be worn, days in a row with their gifts, and piece titles. `npm run test:economy`
 */
import atlas from "../src/art/atlas.json" with { type: "json" };
import { SHOP_ITEMS, COLOR_ITEMS, CONSUMABLE_ITEMS, canBuy, shopItemId } from "../src/content/shop.ts";
import { BOARD_SKINS } from "../src/lib/boardSkin.ts";
import { PLAYER_COLORS, colorItemId, isColorOwned } from "../src/lib/playerColor.ts";
import { PIECE_UNLOCKS, pieceTitle } from "../src/content/pieceUnlocks.ts";
import { GIFTS, lastDays, longestRun, nextRun, runNow } from "../src/domain/progression/days.ts";
import { todayKey } from "../src/domain/progression/leveling.ts";
import { DAILY_TASK_COINS } from "../src/domain/training/daily.ts";
import type { Puzzle } from "../src/content/puzzles/index.ts";
import { MATCH_COINS, PUZZLE_COINS, useProfileStore, type RecordMatchArgs } from "../src/state/profileStore.ts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean) {
  if (cond) pass++;
  else { fail++; console.error("✗", name); }
}

// ---- Board skins ----
ok("classic skin is free", BOARD_SKINS.find((s) => s.id === "classic")?.price === 0);
ok("non-classic skins cost coins", BOARD_SKINS.filter((s) => s.id !== "classic").every((s) => s.price > 0));
ok("every board and every hero colour is painted", BOARD_SKINS.every((s) => s.id in atlas.boards) && PLAYER_COLORS.every((c) => atlas.colours.includes(c.id)));
ok("legendary material boards exist", ["gold", "diamond", "void", "grass", "snow", "lava"].every((id) => BOARD_SKINS.some((s) => s.id === id)));

// ---- Shop ----
ok("shop excludes the free classic", SHOP_ITEMS.every((i) => i.refId !== "classic"));
ok("shop items map to a real skin + positive price", SHOP_ITEMS.every((i) => i.price > 0 && BOARD_SKINS.some((s) => s.id === i.refId)));
ok("shop item ids use the board- prefix", SHOP_ITEMS.every((i) => i.id === shopItemId(i.refId)));

const item = SHOP_ITEMS[0];
ok("canBuy true with enough coins, not owned", canBuy(item.price, {}, item) === true);
ok("canBuy false when short on coins", canBuy(item.price - 1, {}, item) === false);
ok("canBuy false when already owned", canBuy(item.price + 999, { [item.id]: true }, item) === false);

// ---- Premium avatar colours ----
ok("free colours have price 0", PLAYER_COLORS.filter((c) => ["gold", "red", "blue", "green", "purple"].includes(c.id)).every((c) => c.price === 0));
ok("premium colours cost coins", COLOR_ITEMS.length > 0 && COLOR_ITEMS.every((i) => i.price > 0 && i.kind === "color"));
ok("colour item ids use the color- prefix", COLOR_ITEMS.every((i) => i.id === colorItemId(i.refId as never)));
ok("free colour is owned without purchase", isColorOwned("gold", {}) === true);
ok("premium colour needs purchase", isColorOwned("diamond", {}) === false && isColorOwned("diamond", { "color-diamond": true }) === true);

// ---- Consumables ----
ok("consumables are repeatable items with a grant", CONSUMABLE_ITEMS.every((i) => i.kind === "consumable" && i.price > 0 && (i.grant ?? 0) >= 1));
ok("nobody has to buy a day off", !CONSUMABLE_ITEMS.some((i) => /freeze/.test(i.id)));

// ---- Days in a row ----
ok("the next day goes on", nextRun("2026-06-15", 4, "2026-06-16") === 5);
ok("a second lesson on the same day changes nothing", nextRun("2026-06-16", 5, "2026-06-16") === 5);
ok("one day off costs nothing", nextRun("2026-06-14", 4, "2026-06-16") === 5);
ok("two days off in a row cost nothing", nextRun("2026-06-13", 4, "2026-06-16") === 5);
ok("after three the run starts again with this day", nextRun("2026-06-12", 4, "2026-06-16") === 1);
ok("the very first day is a run of one", nextRun(null, 0, "2026-06-16") === 1);
ok("the run stands through two days off, and is over after that before anything is played", runNow("2026-06-13", 4, "2026-06-16") === 4 && runNow("2026-06-12", 4, "2026-06-16") === 0 && runNow(null, 0, "2026-06-16") === 0);
ok("across the end of a year and a leap day", nextRun("2027-12-31", 9, "2028-01-01") === 10 && nextRun("2028-02-28", 9, "2028-02-29") === 10 && nextRun("2028-02-27", 9, "2028-03-01") === 10);
ok("a clock that was put back takes nothing away and adds nothing", nextRun("2026-06-17", 5, "2026-06-16") === 5);
{
  // In spring a day has 23 hours, in autumn 25, and some places change at midnight or cross the date line.
  const zones = ["UTC", "Europe/Berlin", "America/New_York", "America/Santiago", "Australia/Lord_Howe", "Pacific/Apia", "Asia/Dubai", "Africa/Cairo"];
  const here = process.env.TZ;
  const broken = zones.flatMap((zone) => {
    process.env.TZ = zone;
    const days = Array.from({ length: 730 }, (_, i) => todayKey(new Date(2027, 0, 1 + i, 20)));
    return days.slice(1).flatMap((day, i) => (nextRun(days[i], 1, day) === 2 && lastDays([], day).at(-2)!.date === days[i] ? [] : `${zone} ${day}`));
  });
  process.env.TZ = here ?? "";
  ok(`no day of two years breaks a run in ${zones.length} time zones (${broken.slice(0, 5)})`, !broken.length);
}
ok("the longest run among the days played", longestRun(["2026-06-01", "2026-06-02", "2026-06-05", "2026-06-09", "2026-06-10"]) === 3 && longestRun([]) === 0);
{
  const week = lastDays(["2026-06-10", "2026-06-12"], "2026-06-12");
  ok("the week ends today and lights the days that were played", week.map((d) => d.date.slice(8) + d.letter + (d.played ? "!" : "")).join(" ") === "06S 07S 08M 09T 10W! 11T 12F!");
}
ok("gifts for days played come further and further apart, each larger than the last", GIFTS.every(({ days, coins }, i) => !i || (days > GIFTS[i - 1].days && coins > GIFTS[i - 1].coins)));

// ---- What a day pays (the store plays from memory here, because Node has no database) ----
{
  const { getState, setState } = useProfileStore;
  const solve = (i: number) => getState().recordPuzzle({ id: `p${i}`, fen: "", line: ["a1a2"], theme: "mateInOne", rating: 400 } as unknown as Puzzle, { solved: true, clean: true, move: "a1a2" });
  const paid: number[] = [];
  let xp = 0;
  for (let i = 0; i < 12; i++) { const r = await solve(i); paid.push(r.coins); xp += r.xpAwarded; }
  ok(`the first ten puzzles of a day pay ${PUZZLE_COINS} coins each (${paid})`, paid.join() === [...Array(10).fill(PUZZLE_COINS), 0, 0].join());
  ok("the others still bring XP and strength", getState().xp === xp && xp > 0 && getState().coins === 10 * PUZZLE_COINS + DAILY_TASK_COINS.puzzle);
  ok("a puzzle solved again pays nothing", (await solve(0)).coins === 0);

  const newDay = () => setState({ coins: 0, daily: null, days: [], streak: 0, lastActiveDate: null, matches: [] });
  let startedAt = 0;
  const match = (outcome: "win" | "draw" | "loss", moves: number, reason = "checkmate") => getState().recordMatch({ opponentId: "pip", opponentName: "", opponentRating: 300, xpReward: 18, outcome, helped: false, reason, userColor: "w", moves, pgn: "", sans: [], startedAt: ++startedAt, finishedAt: 1 } as RecordMatchArgs);
  newDay();
  const matches = [await match("win", 31), await match("loss", 40), await match("win", 50)].map((r) => r.coins);
  ok(`two matches a day pay, by their result (${matches})`, matches.join() === [MATCH_COINS.win, MATCH_COINS.loss, 0].join() && MATCH_COINS.win > MATCH_COINS.draw && MATCH_COINS.draw > MATCH_COINS.loss && MATCH_COINS.loss > 0);
  newDay();
  const quick = await match("loss", 4, "resignation");
  ok("a match given up at once pays nothing, ticks no quest and is no day played", quick.coins === 0 && getState().coins === 0 && !getState().daily?.playTaskDone && !getState().days.length && getState().streak === 0);
  ok("a quick checkmate is a real match", (await match("win", 7)).coins === MATCH_COINS.win && getState().daily?.playTaskDone === true && getState().streak === 1 && getState().days.join() === todayKey());
  newDay();
  setState({ claimedRewards: {} });
  await getState().claimReward("days-3", 0, 30);
  await getState().claimReward("days-3", 0, 30);
  ok("a gift is paid once and makes no day played", getState().coins === 30 && getState().streak === 0 && !getState().days.length);
  newDay();
  setState({ completed: { captures: true } });
  const known = getState().xp;
  const again = [await getState().completeLesson("captures", 40), await getState().completeLesson("captures", 40)];
  ok("a lesson played again brings no XP a second time, but it is the day's lesson, once", !again.includes(true) && getState().xp === known && getState().daily?.academyTaskDone === true && getState().streak === 1 && getState().days.join() === todayKey() && getState().coins === DAILY_TASK_COINS.academy);
}

// ---- Piece titles ----
ok("all six pieces have a title", PIECE_UNLOCKS.every((p) => p.title.length > 0 && p.tagline.length > 0));
ok("pawn title is Recruit", pieceTitle("pawn") === "Recruit");
ok("no hero carries a title that chess awards", PIECE_UNLOCKS.every((p) => !/master$/i.test(p.title)));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All economy checks passed");
