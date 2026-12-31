/**
 * The five moments that should feel special: a capture, a check, checkmate, a new level and another day of a run.
 * Each has to move, sound and buzz in a way of its own. With Reduce Motion nothing moves, and all the rest stays.
 * In the iPhone app the phone's own motor gets the same rhythm. Whether it feels right only a real phone can tell.
 * And the music: an iPhone ignores the loudness of an audio element, so what is heard is measured before the loudspeaker.
 *
 *   npx tsx scripts/momentsCheck.mts
 *
 * Needs an export first (`npm run build:static`). Exits 1 when a check fails.
 */
import type { Page } from "playwright";
import { beats } from "@/lib/haptics";
import { inTheApp, launch, seed, serveOut } from "./browser.mts";
import { DAY, PLAYER, play } from "./uiStates.mts";

let failed = 0, count = 0;
function check(name: string, ok: boolean, seen?: unknown) {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(seen)}`}`);
}

type Felt = { moves: string[]; notes: number[]; buzz: unknown[]; early: string[]; words: string };
const server = await serveOut();
const browser = await launch();

/** Everything a player sees moving, hears and feels, written down by the page itself. */
function listen() {
  const felt = { moves: new Set<string>(), notes: [] as number[], buzz: [] as unknown[], early: new Set<string>() };
  Object.assign(window, { felt });
  Object.defineProperty(navigator, "vibrate", { value: (pattern: unknown) => (felt.buzz.push(pattern), true) });
  const set = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (value, time) {
    if (value > 20) felt.notes.push(value); // pitches; volumes stay below 1
    return set.call(this, value, time);
  };
  const visible = (sel: string) => [...document.querySelectorAll(sel)].some((el) => getComputedStyle(el).opacity !== "0");
  (function watch() {
    const now = document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? "jolt");
    for (const name of now) felt.moves.add(name);
    const taken = document.querySelector<HTMLElement>(".man.taken");
    if (taken) {
      const [of, on] = [taken.querySelector(".sprite")!.getBoundingClientRect(), taken.getBoundingClientRect()];
      if (Math.abs(of.bottom - on.bottom) > 1) felt.early.add(`the taken piece jumps by ${Math.round(of.bottom - on.bottom)} px`);
    }
    if (now.includes("transform")) { // the piece is still on its way
      if (visible('[data-mark="check"] > .mark')) felt.early.add("the king's square is red");
      if (visible(".fall")) felt.early.add("the king falls");
      if (visible(".shade")) felt.early.add("the board darkens");
      if (document.querySelector("[data-mate]") && getComputedStyle(document.querySelector(".rank")!).color === getComputedStyle(document.body).color) felt.early.add("the numbers change");
    }
    requestAnimationFrame(watch);
  })();
}
async function moments(motion: "no-preference" | "reduce", app = false) {
  /** A player of its own for each moment, because the practice board remembers its last game. */
  const player = async () => {
    const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 }, reducedMotion: motion });
    await context.addInitScript(() => { globalThis.__name = (f) => f; localStorage.setItem("rang-onboarded", "1"); });
    await context.addInitScript(listen);
    if (app) await context.addInitScript(inTheApp);
    return context.newPage();
  };
  const during = async (page: Page, act: () => Promise<void>, words: () => Promise<string>): Promise<Felt> => {
    await page.waitForTimeout(700); // what came before has ended
    await page.evaluate(() => { const f = (window as never as { felt: { moves: Set<string>; notes: number[]; buzz: unknown[]; early: Set<string> } }).felt; f.moves.clear(); f.early.clear(); f.notes.length = f.buzz.length = 0; });
    await act();
    await page.waitForTimeout(700);
    const felt = await page.evaluate(() => { const f = (window as never as { felt: { moves: Set<string>; notes: number[]; buzz: unknown[]; early: Set<string> } }).felt; return { moves: [...f.moves], notes: f.notes, buzz: f.buzz, early: [...f.early] }; });
    const all = { ...felt, words: await words() };
    await page.context().close();
    return all;
  };
  /** The last of these moves on the practice board, where one person moves both sides. */
  const onBoard = async (...line: string[]) => {
    const page = await player();
    await page.goto("/play/");
    await page.getByRole("button", { name: /^Practice board/ }).click();
    for (const uci of line.slice(0, -1)) await play(page, uci);
    return during(page, () => play(page, line.at(-1)!), () => page.locator("main [aria-live]").filter({ hasText: / from / }).innerText());
  };
  /** Coming back to Home with something new to celebrate. */
  const atHome = async (name: RegExp, seen: Record<string, string>) => {
    const page = await player();
    await page.clock.setFixedTime(new Date(`${DAY}T12:00:00`));
    await page.goto("/");
    await seed(page, PLAYER);
    await page.evaluate((seen) => { for (const [k, v] of Object.entries(seen)) localStorage.setItem(k, v); }, { "rang-celeb-seeded": "1", "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true, queen: true, king: true }), ...seen });
    await page.goto("/profile/");
    return during(page, () => page.getByRole("link", { name: "Home" }).first().click(), () => page.getByRole("dialog", { name }).innerText());
  };
  return {
    capture: await onBoard("e2e4", "d7d5", "e4d5"),
    check: await onBoard("e2e4", "f7f6", "d1h5"),
    checkmate: await onBoard("f2f3", "e7e5", "g2g4", "d8h4"),
    "a new level": await atHome(/^Level/, { "rang-seen-level": "1", "rang-seen-streak": DAY }),
    "a day of a run": await atHome(/^A run of/, { "rang-seen-level": "99", "rang-seen-streak": "" }),
  };
}

const [full, calm, app] = await Promise.all([moments("no-preference"), moments("reduce"), moments("reduce", true)]);
const names = Object.keys(full) as (keyof typeof full)[];
const SAID = { capture: /takes a pawn/, check: /Check\.$/, checkmate: /Checkmate\.$/, "a new level": /Level \d+/, "a day of a run": /A run of 5 days/ };
for (const name of names) {
  const others = names.filter((n) => n !== name);
  const own = full[name].moves.filter((m) => !others.some((n) => full[n].moves.includes(m)));
  check(`${name}: it moves in a way of its own`, own.length > 0, full[name].moves);
  if (own.length) console.log(`      ${own.join(", ")}; ${full[name].notes.length} notes; buzz ${JSON.stringify(full[name].buzz)}`);
  for (const sense of ["notes", "buzz"] as const)
    check(`${name}: ${sense === "notes" ? "a sound" : "a vibration"} of its own`, full[name][sense].length > 0 && others.every((n) => JSON.stringify(full[n][sense]) !== JSON.stringify(full[name][sense])), full[name][sense]);
  const asked = full[name].buzz.flatMap((pattern) => beats(pattern as number[]).map(([weight]) => weight.toUpperCase()));
  check(`${name}, in the iPhone app: the phone's motor is asked for it (${asked.join(", ").toLowerCase()})`, JSON.stringify(app[name].buzz) === JSON.stringify(asked), app[name].buzz);
  if (/^c/.test(name)) check(`${name}: nothing gives it away before the piece has landed`, full[name].early.length === 0, full[name].early);
  check(`${name}, Reduce Motion: nothing moves`, calm[name].moves.length === 0, calm[name].moves);
  check(`${name}, Reduce Motion: same sound and vibration, and words that say it`, JSON.stringify([calm[name].notes, calm[name].buzz]) === JSON.stringify([full[name].notes, full[name].buzz]) && SAID[name].test(calm[name].words), calm[name]);
}

/** An ear before the loudspeaker. */
function hear() {
  const { connect } = AudioNode.prototype, ears: AnalyserNode[] = [];
  AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode, ...rest: number[]) {
    if (!(to instanceof AudioDestinationNode)) return connect.call(this, to, ...rest as []);
    const ear = new AnalyserNode(this.context, { fftSize: 8192 });
    ears.push(ear);
    connect.call(this, ear);
    return connect.call(ear, to);
  } as typeof connect;
  const loud = () => Math.max(0, ...ears.map((ear) => { const wave = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(wave); return Math.hypot(...wave) / Math.sqrt(wave.length); }));
  Object.assign(window, { loud, states: () => [...new Set(ears.map((ear) => ear.context.state))].join() });
}
{
  const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => { globalThis.__name = (f) => f; for (const [k, v] of Object.entries({ "rang-onboarded": "1", "rang-sound": "off", "rang-sound-mig": "1" })) localStorage.setItem(k, v); });
  await context.addInitScript(hear);
  const page = await context.newPage();
  const ask = <T,>(what: "loud" | "states") => page.evaluate((what) => (window as never as Record<string, () => T>)[what](), what);
  /** The loudest moment of one second. */
  const heard = async () => { let most = 0; for (let i = 0; i < 12; i++) { await page.waitForTimeout(80); most = Math.max(most, await ask<number>("loud")); } return most; };
  const until = async (what: () => Promise<boolean>) => { for (let i = 0; i < 50 && !(await what()); i++) await page.waitForTimeout(100); };
  const hide = (hidden: boolean) => page.evaluate((hidden) => { Object.defineProperty(document, "hidden", { configurable: true, value: hidden }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).first().click();
  check("music: silent until it is switched on", (await heard()) === 0);
  await page.getByRole("switch", { name: "Music" }).click();
  await until(async () => (await ask<number>("loud")) > 0);
  const usual = await heard();
  check("music: one tap, and it plays", usual > 0.001, usual);
  await page.getByRole("slider", { name: "Loudness of the music" }).fill("60");
  await page.waitForTimeout(400);
  const twice = await heard();
  check("music: the slider changes what is heard, 0.6 is twice as loud as 0.3", Math.abs(twice / usual - 2) < 0.3, [usual, twice]);
  await hide(true);
  await until(async () => (await ask("states")) === "suspended");
  check("music: silent while the app is in the background", (await ask("states")) === "suspended", await ask("states"));
  await hide(false);
  await until(async () => (await ask("states")) === "running");
  check("music: goes on when the app comes back", (await ask("states")) === "running" && (await heard()) > 0.001, await ask("states"));
  await page.getByRole("switch", { name: "Music" }).click();
  await page.waitForTimeout(400);
  check("music: off is off", (await heard()) === 0, await heard());
  check("music: no audio element, which would ignore the slider and the silent switch of an iPhone", (await page.locator("audio, video").count()) === 0);
  await context.close();
}

await browser.close();
server.close();
console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} of ${count}`);
process.exit(failed ? 1 : 0);
