/** The capsule machines: what is in them, what opens them, and that the draw is as fair as the sign says. `npm run test:capsules` */
import { readFileSync } from "node:fs";
import atlas from "@/art/atlas.json";
import { ALL_LESSONS, BOSSES } from "@/content/academy";
import { MACHINES, RANKS, type Prize } from "@/content/capsules";
import { OPPONENTS } from "@/content/opponents";
import { CONSUMABLE_ITEMS, SHOP_ITEMS } from "@/content/shop";
import { TITLES } from "@/content/titles";
import { draw, inside, odds, tokensEarned, tokensLeft } from "@/domain/progression/capsules";
import { newCard, review, SKILL, type ReviewCard } from "@/domain/training/srs";
import { BOARD_SKINS } from "@/lib/boardSkin";
import { PIECE_SETS } from "@/lib/pieceSet";
import { PLAYER_COLORS } from "@/lib/playerColor";
import { useProfileStore } from "@/state/profileStore";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean) {
  if (cond) pass++;
  else { fail++; console.error("✗", name); }
}

// ---- What is in them ----
const all = MACHINES.flatMap((m) => m.prizes);
ok(`seven machines with ten prizes each (${MACHINES.map((m) => m.prizes.length).join(" ")})`, MACHINES.length === 7 && MACHINES.every((m) => m.prizes.length === 10));
ok("no prize is in two capsules", new Set(all.map((p) => p.id)).size === all.length);
ok("no two prizes of one kind have the same name", new Set(all.map((p) => p.kind + p.label)).size === all.length);
const painted: Record<Prize["kind"], string[]> = { friend: atlas.friends, thing: atlas.things, sky: atlas.skies, burst: atlas.bursts, board: Object.keys(atlas.boards), set: Object.keys(atlas.sets), color: atlas.colours, title: TITLES.map((t) => t.id) };
ok(`every prize is painted (${all.filter((p) => !painted[p.kind].includes(p.ref)).map((p) => p.id)})`, all.every((p) => painted[p.kind].includes(p.ref)));
ok("every friend, thing, sky and burst that is painted is in a capsule", (["friend", "thing", "sky", "burst"] as const).every((k) => painted[k].every((ref) => all.some((p) => p.kind === k && p.ref === ref))));
const worn = { board: BOARD_SKINS, set: PIECE_SETS, color: PLAYER_COLORS, title: TITLES } as Record<string, { id: string; label: string; price: number }[]>;
const strange = all.filter((p) => worn[p.kind]).filter((p) => { const i = worn[p.kind].find((x) => x.id === p.ref); return !i || i.label !== p.label || i.price !== Infinity; });
ok(`boards, sets, colours and titles from a capsule can be worn, have the same name there and no price (${strange.map((p) => p.id)})`, !strange.length);
ok("the landscape of every machine is painted, and each has its own", new Set(MACHINES.map((m) => m.art)).size === 7 && MACHINES.every((m) => readFileSync("src/art/art.css", "utf8").includes(`.a-${m.art}{`)));

// ---- What opens them ----
const START = new Date(2027, 0, 4, 18).getTime();
/** A skill reviewed on the day it is due, `times` times. */
function learned(id: string, times: number): { card: ReviewCard; days: number } {
  let card = newCard(SKILL + id, START);
  let now = START;
  for (let i = 0; i < times; i++) card = review(card, true, (now = card.dueAt + 3_600_000));
  return { card, days: (now - START) / 86_400_000 };
}
const nobody = { completed: {}, cards: {}, bossCleared: {}, matches: [] };
const everything = {
  completed: Object.fromEntries(ALL_LESSONS.map((l) => [l.id, true])),
  cards: Object.fromEntries(ALL_LESSONS.map((l) => [SKILL + l.id, learned(l.id, 3).card])),
  bossCleared: Object.fromEntries(BOSSES.map((b) => [b.id, true])),
  matches: OPPONENTS.flatMap((o) => [{ opponentId: o.id, result: "win" }, { opponentId: o.id, result: "win" }]),
};
ok("a newcomer has no token", tokensEarned(nobody) === 0);
ok("nothing that coins buy is called a token", ![...SHOP_ITEMS, ...CONSUMABLE_ITEMS].some((i) => /token/i.test(`${i.label} ${i.desc ?? ""}`)));
ok(`all deeds together bring as many tokens as there are capsules (${tokensEarned(everything)} for ${all.length})`, tokensEarned(everything) === all.length);
ok("one finished lesson, one token", tokensEarned({ ...nobody, completed: { [ALL_LESSONS[0].id]: true } }) === 1);
ok("one trial, one token", tokensEarned({ ...nobody, bossCleared: { "tier-0": true } }) === 1);
ok("a rival brings one token, however often it is beaten, and none for a draw or a loss", tokensEarned({ ...nobody, matches: [{ opponentId: "pip", result: "loss" }, { opponentId: "pip", result: "draw" }] }) === 0 && tokensEarned({ ...nobody, matches: [{ opponentId: "pip", result: "win" }, { opponentId: "pip", result: "win" }] }) === 1);
const skill = (times: number, miss = false) => { const { card } = learned(ALL_LESSONS[0].id, times); return tokensEarned({ ...nobody, cards: { [card.id]: miss ? review(card, false, card.dueAt) : card } }); };
ok("a skill brings its token when it still holds after a week's rest, not before", skill(0) === 0 && skill(2) === 0 && skill(3) === 1 && learned("x", 3).days - learned("x", 2).days >= 6.9);
ok("a miss later on doesn't take the token back", skill(3, true) === 1);
ok("a missed puzzle's card is no skill", tokensEarned({ ...nobody, cards: { "lc-1": { id: "lc-1", box: 4, dueAt: 0 } } }) === 0);

// ---- The draw does what the sign says ----
/** Mulberry32: the same draws in every run. */
function seeded(a: number) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}
const random = seeded(20261230);
const DRAWS = 100_000;
let worst = 0;
for (let taken = 0; taken < 10; taken++) {
  const machine = MACHINES[taken % 7];
  const owned: Record<string, true> = {};
  for (let i = 0; i < taken; i++) owned[draw(machine, owned, random)!.id] = true;
  const sign = odds(machine, owned);
  const left = inside(machine, owned).length;
  const seen: Record<string, number> = {};
  for (let i = 0; i < DRAWS; i++) { const p = draw(machine, owned, random)!; if (owned[p.id]) seen.twice = (seen.twice ?? 0) + 1; seen[p.rank] = (seen[p.rank] ?? 0) + 1; }
  const off = Math.max(...RANKS.map((r) => Math.abs((seen[r] ?? 0) / DRAWS - (sign.find((s) => s.rank === r)?.left ?? 0) / left)));
  worst = Math.max(worst, off);
  ok(`with ${left} left, ${DRAWS.toLocaleString("en")} draws match the sign within one point (${(off * 100).toFixed(2)})`, off < 0.01 && !seen.twice && left === 10 - taken);
}
ok("each of the ten comes as often as the others", (() => { const n: Record<string, number> = {}; for (let i = 0; i < DRAWS; i++) { const { id } = draw(MACHINES[0], {}, random)!; n[id] = (n[id] ?? 0) + 1; } return Object.keys(n).length === 10 && Object.values(n).every((c) => Math.abs(c / DRAWS - 0.1) < 0.01); })());
{
  const owned: Record<string, true> = {};
  let opened = 0;
  while (tokensLeft({ ...everything, owned }) > 0 && opened < 200) { const m = MACHINES.find((x) => inside(x, owned).length); if (!m) break; const p = draw(m, owned, random)!; ok(`capsule ${opened + 1} holds something new`, !owned[p.id]); owned[p.id] = true; opened++; }
  ok(`the last token opens the last capsule (${opened})`, opened === all.length && !MACHINES.some((m) => inside(m, owned).length) && tokensLeft({ ...everything, owned }) === 0);
  ok("an empty machine gives nothing", draw(MACHINES[0], owned, random) === undefined && odds(MACHINES[0], owned).length === 0);
}
ok("whatever else a player owns takes no token", tokensLeft({ ...nobody, completed: { [ALL_LESSONS[0].id]: true }, owned: { "board-gold": true, "pieces-royal": true } }) === 1);

// ---- Through the store ----
{
  const { getState, setState } = useProfileStore;
  await getState().hydrate();
  const [first, second] = ALL_LESSONS;
  setState({ completed: { [first.id]: true, [second.id]: true }, coins: 7, xp: 9, streak: 3 });
  const both = await Promise.all([getState().openCapsule("snow"), getState().openCapsule("snow"), getState().openCapsule("snow")]);
  const prizes = both.filter((p) => p !== null);
  ok(`three taps with two tokens open two capsules (${both.map((p) => p?.id)})`, prizes.length === 2 && prizes[0].id !== prizes[1].id && prizes.every((p) => MACHINES[3].prizes.includes(p) && getState().owned[p.id]));
  const { coins, xp, streak, days } = getState();
  ok("opening one costs a token and nothing else, and is no day played", coins === 7 && xp === 9 && streak === 3 && !days.length && tokensLeft(getState()) === 0);
  ok("an unknown machine gives nothing", (await getState().openCapsule("casino")) === null);

  const win = (opponentId: string) => ({ opponentId, opponentName: opponentId, opponentRating: 400, xpReward: 10, outcome: "win" as const, helped: true, reason: "checkmate", userColor: "w" as const, moves: 30, pgn: opponentId, sans: [], startedAt: Math.random(), finishedAt: 1 });
  setState({ matches: [] });
  const token = async (id: string) => (await getState().recordMatch(win(id))).token;
  ok("the first win over a rival says that it brings a token", await token("pip") && await token("bramble"));
  setState({ matches: everything.matches as never });
  ok("the next win over the same rival doesn't", !(await token("pip")));
  setState({ cards: { [SKILL + first.id]: { ...learned(first.id, 2).card, dueAt: 0 } } });
  ok("neither does a skill before its week", !(await getState().recordSkill(second.id, true)));
  ok("a skill that holds after its week does, once", (await getState().recordSkill(first.id, true)) && !(await getState().recordSkill(first.id, true)));
}

// ---- Money can't reach it ----
const code = ["src/content/capsules.ts", "src/domain/progression/capsules.ts", "src/features/capsules/CapsuleScreen.tsx"].map((f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "")).join("\n");
const store = readFileSync("src/state/profileStore.ts", "utf8");
const open = store.slice(store.indexOf("openCapsule: inTurn"), store.indexOf("}),", store.indexOf("openCapsule: inTurn")));
ok("no price, coin or purchase in the code of tokens and capsules", !/coin|price|buy|purchase|\bsell|sold\b/i.test(code + open) && open.length > 50);

console.log(`\n${pass} passed, ${fail} failed (${all.length} capsules, draws off by at most ${(worst * 100).toFixed(2)} points)`);
if (fail) process.exit(1);
console.log("✓ The machines do what their signs say");
