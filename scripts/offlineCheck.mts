/**
 * The whole app works offline after one visit to Home, on the website's build and on the export.
 *
 *   npm run build:static && npm run build && npm run check:offline
 *
 * Opens Home, waits until the offline copy is complete, then stops the server for good. The tab that is
 * still open must go on working, and every page must open from its address and read as it did online.
 * Then a new release is published, and the player must get it, whole, without losing the old one first.
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Browser, BrowserContext, Page } from "playwright";
import { ALL_LESSONS } from "@/content/academy";
import { OPENINGS } from "@/content/openings";
import { loadPuzzles } from "@/content/puzzles";
import { climbSet } from "@/domain/training/ladder";
import { launch, returningPlayer, serveOut } from "./browser.mts";
import { play, solve, playLesson, resign, startMatch } from "./uiStates.mts";

const report: string[] = [];
let failed = 0;
function check(what: string, ok: boolean, detail: unknown = "") {
  if (!ok) failed++;
  report.push(`${ok ? "PASS" : "FAIL"}  ${what}${ok || detail === "" ? "" : `\n      ${JSON.stringify(detail).slice(0, 900)}`}`);
}

/** Every page of the export, so a new one can't be forgotten. */
const PAGES = readdirSync("out", { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith("index.html")).map((f) => join("/", dirname(f)))
  .filter((p) => !p.startsWith("/_") && p !== "/404").sort();

/** `next start` on a free port. */
async function serveNext() {
  const next = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "0"], { stdio: ["ignore", "pipe", "inherit"] });
  const url = await new Promise<string>((resolve, reject) => {
    next.stdout.on("data", (d) => { const m = /http:\/\/localhost:\d+/.exec(String(d)); if (m) resolve(m[0]); });
    next.on("exit", () => reject(new Error("next start stopped. Run `npm run build` last, so .next holds the website's build.")));
  });
  return { url, close: () => new Promise<void>((gone) => { next.removeAllListeners("exit").on("exit", () => gone()); next.kill(); }) };
}

/** What a page says once it has settled: boards loaded, a trainer's own move made, the text at rest. */
async function text(page: Page) {
  let last = "";
  for (let same = 0, looks = 0; same < 3 && looks < 100; looks++) {
    const now = await page.locator("main").innerText({ timeout: 2_000 });
    const loading = /Watch the reply\.|White goes first\. Watch\./.test(now) || (await page.locator("main .waiting").count()) > 0;
    same = now === last && now !== "" && !loading ? same + 1 : 0;
    last = now;
    await page.waitForTimeout(60);
  }
  return last;
}
async function each<T>(items: T[], tabs: number, run: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: tabs }, async () => { while (queue.length) await run(queue.shift()!); }));
}

const PHONE = { viewport: { width: 390, height: 844 }, reducedMotion: "reduce", hasTouch: true } as const;
async function player(browser: Browser, baseURL: string, options: object = {}) {
  const context = await browser.newContext({ baseURL, ...PHONE, ...options });
  context.setDefaultTimeout(8_000);
  await returningPlayer(context);
  return context;
}

/** Look at Home once and leave the browser to finish its offline copy. */
async function visitHome(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto("/");
  const size = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    let bytes = 0, files = 0;
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const key of await cache.keys()) { files++; bytes += (await (await cache.match(key))!.blob()).size; }
    }
    return { files, megabytes: Math.round(bytes / 1e5) / 10 };
  });
  return { page, size };
}

async function journey(browser: Browser, name: string, server: { url: string; close: () => unknown }) {
  // What each page says online, read by somebody whose browser keeps no offline copy.
  const online = await player(browser, server.url, { serviceWorkers: "block" });
  const said = new Map<string, string>(), titled = new Map<string, string[]>();
  await each(PAGES, 4, async (path) => {
    const tab = await online.newPage();
    await tab.goto(path);
    said.set(path, await text(tab));
    const title = await tab.title();
    titled.set(title, [...(titled.get(title) ?? []), path]);
    await tab.close();
  });
  await online.close();
  check(`${name}: each of the ${PAGES.length} pages has a title of its own, which VoiceOver says when it comes`, titled.size === PAGES.length, [...titled].filter(([, paths]) => paths.length > 1));

  const [context, reader] = await Promise.all([player(browser, server.url), player(browser, server.url)]);
  const [{ page, size }] = await Promise.all([visitHome(context), visitHome(reader)]);
  const errors: string[] = [];
  for (const c of [context, reader]) c.on("weberror", (e) => errors.push(e.error().message));
  await server.close();
  await Promise.all([context.setOffline(true), reader.setOffline(true)]);
  check(`${name}: one visit to Home keeps ${size.files} files, ${size.megabytes} MB (at most 8)`, size.megabytes <= 8, size);

  const step = async (what: string, run: () => Promise<unknown>) => {
    try { await run(); check(`${name}, offline: ${what}`, true); }
    catch (e) { check(`${name}, offline: ${what}`, false, [String(e).split("\n").slice(0, 3), page.url(), (await page.locator("body").innerText()).slice(0, 200)]); }
  };
  const nav = (label: string) => page.getByRole("navigation").getByRole("link", { name: label }).click();
  const board = () => page.locator('[data-square="e4"]').first().waitFor();

  const first = ALL_LESSONS[0];
  await step("the open tab goes on to the Academy and finishes lesson 1", async () => {
    await nav("Academy");
    await page.locator(`a[href^="/academy/${first.id}"]`).first().click();
    await page.getByRole("heading", { name: first.title }).waitFor();
    await playLesson(page, first.id);
    await page.getByText("Camp built").waitFor();
  });
  await step("its small game", async () => {
    await page.getByRole("button", { name: "Play the game" }).click();
    await page.getByRole("heading", { name: "Three in a row" }).waitFor();
    await board();
  });
  await step("a puzzle", async () => {
    await page.goto("/puzzles?climb=1");
    await board();
    await solve(page, climbSet((await loadPuzzles()).puzzles, 400, {})[0].line); // the same first one for every newcomer
    await page.getByText(/^Solved/).waitFor();
  });
  await step("a match with a hint and a reply from the engine", async () => {
    await page.goto("/play");
    await startMatch(page);
    await page.getByRole("button", { name: "Hint" }).click();
    await page.getByRole("button", { name: "Help me" }).click();
    await page.getByRole("button", { name: "Thanks" }).waitFor();
    await play(page, "e2e4");
    await page.getByText("Your move").waitFor();
    await resign(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator('a[href^="/play/review"]').waitFor(); // only shown once the match is saved
  });
  await step("the review of that match", async () => {
    await page.goto("/profile");
    await page.locator('a[href^="/play/review"]').first().click();
    await page.getByRole("button", { name: /First moment|Done/ }).waitFor();
  });
  await step("the first moves of an opening", async () => {
    const italian = OPENINGS[0];
    await page.goto(`/openings/${italian.id}`);
    await board();
    await play(page, "e2e4");
    await page.getByRole("group", { name: "move 2." }).waitFor(); // the reply has been played
  });
  await step("the music", async () => {
    const seconds = await page.evaluate(async () => (await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await (await fetch("/audio/ambient.wav")).arrayBuffer())).duration);
    if (seconds < 10) throw new Error(`${seconds} s`);
  });
  await step("an address that doesn't exist says so", async () => {
    await page.goto("/nowhere");
    await page.getByText(/no page at this address|offline/i).first().waitFor();
  });
  await context.close();

  // Every page, opened from its address by somebody who has only ever seen Home.
  const wrong: string[] = [], missing = new Set<string>();
  // Left out: Next's look-ahead for links, and the pictures Chromium fetches for its install dialog.
  reader.on("requestfailed", (r) => { if (r.method() === "GET" && !/[?&]_rsc=|\/screenshots\//.test(r.url())) missing.add(r.url().replace(server.url, "")); });
  await each(PAGES, 4, async (path) => {
    const tab = await reader.newPage();
    const now = await tab.goto(path).then(() => text(tab)).catch((e) => String(e).split("\n")[0]);
    const then = said.get(path)!;
    const at = [...now].findIndex((c, i) => c !== then[i]);
    if (now !== then) wrong.push(`${path}: "${now.slice(Math.max(0, at - 20), at + 60)}", online "${then.slice(Math.max(0, at - 20), at + 60)}"`);
    await tab.close();
  });
  check(`${name}, offline: all ${PAGES.length} pages open from their address and read as they do online`, !wrong.length, [wrong.length, ...wrong.slice(0, 6)]);
  check(`${name}, offline: no picture, font, script or sound is missing`, !missing.size, [...missing].slice(0, 8));
  check(`${name}, offline: no error on any page`, !errors.length, [...new Set(errors)].slice(0, 5));
  await reader.close();
}

/** Bars on the phone but no answer from the network: the app must not wait for it. */
async function deadNetwork(browser: Browser) {
  const server = await serveOut();
  const context = await player(browser, server.url);
  const { page } = await visitHome(context);
  server.goSilent();
  await page.locator('a[href="/academy/"]').first().click();
  await page.locator('a[href="/openings/"]').first().click();
  await page.locator('a[href^="/openings/italian"]').first().click(); // a link that Home could not look ahead to
  await page.locator('[data-square="e4"]').first().waitFor({ timeout: 6_000 });
  check("dead network: an opening still opens within 6 seconds", true);
  await context.close();
  server.close();
}

/** Turns the published release into a later one: every built file has a new name, and the old names are gone. */
function publish(folder: string, name: string) {
  const built = join(folder, "_next/static");
  const id = readdirSync(built).find((f) => existsSync(join(built, f, "_buildManifest.js")))!;
  const chunks = readdirSync(built).find((f) => f.startsWith("chunks"))!;
  renameSync(join(built, id), join(built, name));
  renameSync(join(built, chunks), join(built, `chunks-${name}`));
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((f) => /\.(html|js|txt)$/.test(f))) {
    const text = readFileSync(join(folder, file), "utf8").replaceAll(id, name).replaceAll(`static/${chunks}/`, `static/chunks-${name}/`);
    writeFileSync(join(folder, file), file === "sw.js" ? text.replace(/VERSION = "[^"]*"/, `VERSION = "${name}"`) : text);
  }
}

/** Publish later releases while a player has the game open. */
async function newRelease(browser: Browser) {
  const folder = mkdtempSync(join(tmpdir(), "release-"));
  cpSync("out", folder, { recursive: true });
  const server = await serveOut(folder);
  const context = await player(browser, server.url);
  const release = async (page: Page) => /static\/chunks-(\w+)/.exec(await page.content())?.[1] ?? "one";
  const looksForUpdate = async (page: Page) => {
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update().catch(() => {});
      while (registration.installing) await new Promise((r) => setTimeout(r, 50));
    });
    // Browsers stop a worker with nothing to do after half a minute, and only then does the next one take its place.
    const browserTools = await context.newCDPSession(page);
    await browserTools.send("ServiceWorker.enable");
    await browserTools.send("ServiceWorker.stopAllWorkers");
  };

  const first = (await visitHome(context)).page;
  await first.goto("/play/");
  await first.evaluate(() => { (window as { untouched?: boolean }).untouched = true; });
  publish(folder, "two");
  await looksForUpdate(first);
  const second = await context.newPage();
  for (let i = 0; i < 20 && (await second.goto("/").then(() => release(second))) !== "two"; i++) await second.waitForTimeout(100);
  check("new release: the next launch gets it, even with the old one still open in another tab", (await release(second)) === "two");
  const match = (async () => {
    await startMatch(first);
    await play(first, "e2e4");
    await first.getByText("Your move").waitFor();
    return first.evaluate(() => (window as { untouched?: boolean }).untouched ? "played" : "the page was loaded again");
  })();
  const outcome = await match.catch((e) => String(e).split("\n").slice(0, 4).join(" "));
  check("new release: the tab with the old one still finds its board and engine, and a match can be played", outcome === "played", outcome);
  await first.goto("/"); // not to the rivals: there the match goes on
  await first.getByRole("navigation").getByRole("link", { name: "Academy" }).click();
  await first.locator('a[href^="/academy/"]').first().waitFor();
  check("new release: that tab moves on to it with the next page", (await release(first)) === "two");

  // A release that can't be fetched whole must not replace one that works.
  publish(folder, "three");
  rmSync(join(folder, "puzzles/index.html"));
  await looksForUpdate(second);
  server.close(); // from here on nothing answers, which is as good as offline
  await Promise.all([first.close(), second.close()]);
  const third = await context.newPage();
  await third.goto("/puzzles/?climb=1");
  await third.locator('[data-square="e4"]').first().waitFor();
  check("new release: a broken one is refused and the working one still plays offline", (await release(third)) === "two");
  await context.close();
  rmSync(folder, { recursive: true });
}

const browser = await launch();
/** Reports a part that breaks off, or that has not come to an end after a minute and a half. */
const whole = (name: string, part: Promise<void>) =>
  Promise.race([part, new Promise<never>((_, late) => setTimeout(late, 90_000, "still not finished after 90 seconds").unref())])
    .catch((e) => check(name, false, String(e).split("\n").slice(0, 3)));
await Promise.all([
  whole("website", serveNext().then((server) => journey(browser, "website", server))),
  whole("export", serveOut().then((server) => journey(browser, "export", server))),
  whole("new release", newRelease(browser)),
  whole("dead network: an opening still opens within 6 seconds", deadNetwork(browser)),
]);
await browser.close();
const part = (line: string) => /^\w+ +([\w ]+)/.exec(line)![1];
console.log(report.sort((a, b) => part(a).localeCompare(part(b))).join("\n"));
console.log(failed ? `\nFAILED: ${failed} of ${report.length}` : `\nPASSED: ${report.length} of ${report.length}`);
process.exit(failed ? 1 : 0);
