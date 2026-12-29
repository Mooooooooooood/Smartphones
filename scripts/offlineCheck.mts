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
import { appendFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Browser, BrowserContext, Page } from "playwright";
import { OPENINGS } from "@/content/openings";
import { BEGINNER_PUZZLES } from "@/content/puzzles/beginner";
import { launch, returningPlayer, serveOut } from "./browser.mts";
import { play, playLesson } from "./uiStates.mts";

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
    const loading = now.includes("Watch the reply") || (await page.locator("main .tab-skeleton").count()) > 0;
    same = now === last && now !== "" && !loading ? same + 1 : 0;
    last = now;
    await page.waitForTimeout(60);
  }
  return last;
}
/** Playwright's own waitForFunction takes the promise of an async test for a yes. */
async function until(page: Page, test: () => Promise<boolean>) {
  for (let i = 0; i < 160; i++) {
    if (await page.evaluate(test)) return;
    await page.waitForTimeout(50);
  }
  throw new Error(`never happened: ${test}`);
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
  const said = new Map<string, string>();
  await each(PAGES, 4, async (path) => {
    const tab = await online.newPage();
    await tab.goto(path);
    said.set(path, await text(tab));
    await tab.close();
  });
  await online.close();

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

  await step("the open tab goes on to the Academy and finishes lesson 1", async () => {
    await nav("Academy");
    await page.locator('a[href^="/academy/coordinates"]').first().click();
    await page.getByText("Every square has a name").waitFor();
    await playLesson(page, "coordinates");
    await page.getByText(/Lesson mastered|earned/).first().waitFor();
  });
  await step("a puzzle", async () => {
    await page.goto("/puzzles");
    await board();
    const rated = await page.getByText(/difficulty \d+/).innerText();
    const puzzle = BEGINNER_PUZZLES.find((p) => rated.includes(`difficulty ${p.rating}`))!;
    await play(page, puzzle.correctUci);
    await page.getByText(/^Solved/).waitFor();
  });
  await step("a match with a hint and a reply from the engine", async () => {
    await page.goto("/play");
    await page.getByText("Pip the Pawn").first().click();
    await page.getByRole("button", { name: /START MATCH/ }).click();
    await board();
    await page.getByRole("button", { name: /Hint/ }).click();
    await play(page, "e2e4");
    await page.getByText("Your move").waitFor();
    await page.getByRole("button", { name: /Resign/ }).click();
    await page.locator('a[href^="/play/review"]').waitFor(); // only shown once the match is saved
  });
  await step("the review of that match", async () => {
    await page.goto("/profile");
    await page.getByText("Pip the Pawn").first().click();
    await page.getByText("All moves checked").waitFor();
  });
  await step("the first moves of an opening", async () => {
    const italian = OPENINGS[0];
    await page.goto(`/openings/${italian.id}`);
    await board();
    await play(page, "e2e4");
    await page.getByText("Move 2", { exact: true }).waitFor();
  });
  await step("the music file, in parts, the way iPhones ask for it", async () => {
    const part = await page.evaluate(async () => {
      const res = await fetch("/audio/ambient.wav", { headers: { range: "bytes=100-199" } });
      return [res.status, (await res.arrayBuffer()).byteLength, res.headers.get("content-range")?.split("/")[0]].join();
    });
    if (part !== "206,100,bytes 100-199") throw new Error(part);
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
  await page.locator('a[href="/openings/"]').first().click();
  await page.locator('a[href^="/openings/italian"]').first().click(); // a link that Home could not look ahead to
  await page.locator('[data-square="e4"]').first().waitFor({ timeout: 6_000 });
  check("dead network: an opening still opens within 6 seconds", true);
  await context.close();
  server.close();
}

/** Publish a second release while a player has the first one open. */
async function newRelease(browser: Browser) {
  const folder = mkdtempSync(join(tmpdir(), "release-"));
  cpSync("out", folder, { recursive: true });
  const server = await serveOut(folder);
  const context = await player(browser, server.url);
  const first = (await visitHome(context)).page;
  const release = async (page: Page, path = "/about/") => (await (await page.goto(path))!.text()).includes("<!-- release 2 -->") ? 2 : 1;
  appendFileSync(join(folder, "about/index.html"), "<!-- release 2 -->");
  writeFileSync(join(folder, "sw.js"), readFileSync(join(folder, "sw.js"), "utf8").replace(/VERSION = "[^"]*"/, 'VERSION = "release-2"'));
  check("new release: a player in the middle of the old one stays on it", (await release(first)) === 1);
  await until(first, async () => Boolean((await navigator.serviceWorker.ready).waiting));
  await first.close();
  const second = await context.newPage();
  await second.goto("/");
  await until(second, async () => (await caches.keys()).length === 1);
  check("new release: the next launch gets it", (await release(second)) === 2);

  // A release that can't be fetched whole must not replace one that works.
  writeFileSync(join(folder, "sw.js"), readFileSync(join(folder, "sw.js"), "utf8").replace(/VERSION = "[^"]*"/, 'VERSION = "release-3"'));
  rmSync(join(folder, "puzzles/index.html"));
  await second.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing!;
      worker.addEventListener("statechange", () => { if (worker.state === "redundant") (window as { refused?: boolean }).refused = true; });
    });
    await registration.update().catch(() => {});
  });
  await until(second, async () => Boolean((window as { refused?: boolean }).refused));
  server.close();
  await context.setOffline(true);
  await second.close();
  const third = await context.newPage();
  check("new release: a broken one is refused and the working one still plays offline", (await release(third)) === 2 && (await third.goto("/puzzles/"))!.ok());
  await context.close();
  rmSync(folder, { recursive: true });
}

const browser = await launch();
const failing = (name: string) => (e: unknown) => check(name, false, String(e).split("\n").slice(0, 3));
await Promise.all([
  serveNext().then((server) => journey(browser, "website", server)).catch(failing("website")),
  serveOut().then((server) => journey(browser, "export", server)).catch(failing("export")),
  newRelease(browser).catch(failing("new release")),
  deadNetwork(browser).catch(failing("dead network: an opening still opens within 6 seconds")),
]);
await browser.close();
const part = (line: string) => /^\w+ +([\w ]+)/.exec(line)![1];
console.log(report.sort((a, b) => part(a).localeCompare(part(b))).join("\n"));
console.log(failed ? `\nFAILED: ${failed} of ${report.length}` : `\nPASSED: ${report.length} of ${report.length}`);
process.exit(failed ? 1 : 0);
