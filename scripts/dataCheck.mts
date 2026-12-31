/**
 * Progress is never lost: the exported app in a real browser, with its real database.
 *
 *   npm run build:static && npm run check:data
 *
 * 1. Every kind of screen, opened directly, keeps the stored progress when something is finished there.
 * 2. A stored profile that is slow to read, or can't be read, is never overwritten; a save that fails is
 *    reported and made up for; two open tabs don't undo each other.
 * 3. Export, reset, import gives back every table and every setting; a bad file changes nothing.
 * 4. Databases of all shipped versions, 1 to 6, open in today's app with every row kept.
 * 5. An iPhone that runs out of space may empty what a web view keeps. The app brings everything back from a copy of its own.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { BrowserContext, Page } from "playwright";
import { lessonsForTier } from "@/content/academy";
import { OPENINGS } from "@/content/openings";
import { loadPuzzles } from "@/content/puzzles";
import { todayKey } from "@/domain/progression/leveling";
import { DEFAULT_PUZZLE_RATING } from "@/domain/progression/rating";
import { dailyPuzzle } from "@/domain/training/dailyPuzzle";
import { inTheApp, launch, returningPlayer, seed, serveOut, stored, type Stored } from "./browser.mts";
import { finishOpening, play, playLesson, PLAYER, resign, solve, startMatch } from "./uiStates.mts";

let passed = 0;
let failed = 0;
function check(what: string, ok: boolean, detail: unknown = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${ok || detail === "" ? "" : `\n      ${JSON.stringify(detail).slice(0, 900)}`}`);
}

/* ---------- what the browser has stored ---------- */

type Row = Record<string, unknown>;
/** Same rows, in any order. */
const sorted = (rows: object[]) => rows.map((r) => JSON.stringify(Object.entries(r).sort())).sort();
const same = (a: object[], b: object[]) => isDeepStrictEqual(sorted(a), sorted(b));
type Profile = typeof RICH.profile[0];
const profileOf = (s: Stored) => s.tables.profile[0] as unknown as Profile;

/** The stored profile once it meets a condition, or as it is after three seconds. */
async function settled(page: Page, ready: (p: Profile) => boolean) {
  for (let i = 0; i < 30; i++) {
    const p = profileOf(await stored(page));
    if (p && ready(p)) break;
    await page.waitForTimeout(100);
  }
  return profileOf(await stored(page));
}

const RICH = {
  ...PLAYER,
  profile: [{
    ...PLAYER.profile[0], xp: 4200, coins: 1240, streak: 12, lastActiveDate: todayKey(),
    owned: { "board-gold": true, "friend-hare": true }, consumables: { "consumable-hint": 2, "consumable-skip": 1, "consumable-freeze": 1 },
  }],
};
const before = RICH.profile[0];
/** Days off are free now: the Streak Freeze this player holds turns back into the 70 coins it cost. */
const { "consumable-freeze": _freeze, ...CONSUMABLES } = before.consumables;
void _freeze;
const COINS = before.coins + 70;
/** Nothing that was earned or bought may shrink. */
const kept = (p?: Profile) =>
  !!p && p.xp >= before.xp && p.streak >= before.streak && p.bestPuzzleRating >= before.bestPuzzleRating && p.owned["board-gold"] && p.owned["friend-hare"] &&
  Object.entries(CONSUMABLES).every(([id, n]) => p.consumables[id as keyof typeof before.consumables] >= n) && !("consumable-freeze" in p.consumables);

/* ---------- a player in a browser of their own ---------- */

const server = await serveOut();
const browser = await launch();
async function player(name: string, run: (page: Page, context: BrowserContext) => Promise<void>, { rows = RICH as Record<string, object[]> | null, returning = true, options = {} } = {}) {
  const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 }, reducedMotion: "reduce", ...options });
  context.setDefaultTimeout(8_000);
  await context.addInitScript("globalThis.__name = (f) => f"); // tsx names functions with a helper that pages don't have
  if (returning) await returningPlayer(context);
  const page = await context.newPage();
  page.on("dialog", (d) => void d.accept());
  try {
    // The level comes from the rows, not from playing, so the window that celebrates it would lie over the page at some moment.
    if (rows) { await page.goto("/"); await seed(page, rows); await page.evaluate(() => localStorage.setItem("rang-seen-level", "99")); }
    await run(page, context);
  } catch (e) {
    check(`${name}: steps ran`, false, [...String(e).split("\n").slice(0, 3), "On the screen:", await page.locator("body").innerText().catch(() => "nothing")]);
  }
  await context.close();
}

/* ---------- 1. every kind of screen, opened directly ---------- */

const opening = OPENINGS.find((o) => o.lines.length === 1)!; // no branches, so every move is known in advance
async function buyHints(page: Page) {
  await page.getByRole("button", { name: "Open shop" }).click();
  await page.getByRole("radio", { name: "Items" }).click();
  await page.getByRole("listitem", { name: "Hints" }).getByRole("button").click();
  await page.getByRole("button", { name: /^Buy/ }).click();
}
/** Screens with a board have no shop, so the way there leads out through their X. */
const leaveAndBuy = (exit: string) => async (page: Page) => {
  await page.getByRole("button", { name: exit }).or(page.getByRole("link", { name: exit })).click();
  await buyHints(page);
};
async function lose(page: Page) {
  await startMatch(page);
  await play(page, "e2e4");
  await resign(page);
}
const lesson = lessonsForTier(1)[3].id; // the first one this player hasn't finished
const book = await loadPuzzles();
const today = (rating: number = DEFAULT_PUZZLE_RATING) => dailyPuzzle(book, rating);

/** What it brings or costs. A plus is the least, because the day's quests pay as well. */
const VISITS: { path: string; act: (page: Page) => Promise<unknown>; coins: number }[] = [
  { path: `/openings/${opening.id}/`, act: (p) => finishOpening(p, opening), coins: 40 },
  { path: `/academy/${lesson}/`, act: (p) => playLesson(p, lesson), coins: 10 },
  { path: "/puzzles/?daily=1", act: (p) => solve(p, today(before.puzzleRating).line), coins: 20 },
  { path: "/play/", act: lose, coins: 0 },
  { path: "/play/review/?id=1", act: leaveAndBuy("Leave the review"), coins: -25 },
  ...["/openings/", "/academy/", "/profile/"].map((path) => ({ path, act: buyHints, coins: -25 })),
];
const visits = VISITS.map(({ path, act, coins }) => () =>
  player(path, async (page) => {
    await page.goto(path);
    await act(page);
    const after = await settled(page, (p) => p.updatedAt > 1);
    check(`${path} opened directly: progress kept, coins ${coins < 0 ? "" : "+"}${coins}`, !!kept(after) && (coins > 0 ? after.coins >= COINS + coins : after.coins === COINS + coins), after);
  }));

/* ---------- 2. a profile that is slow to read, or can't be read ---------- */

const slowRead = () =>
  player("slow database", async (page, context) => {
    // A second tab holds the table, so the app's read has to wait while the player already plays.
    const other = await context.newPage();
    await other.goto("/icon-192.png");
    await other.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve) => { const open = indexedDB.open("tabiya"); open.onsuccess = () => resolve(open.result); });
      const store = db.transaction("profile", "readwrite").objectStore("profile");
      const hold = () => { if (!(window as { release?: boolean }).release) store.get("nobody").onsuccess = hold; };
      hold();
    });
    await page.goto(`/openings/${opening.id}/`);
    await finishOpening(page, opening);
    await other.evaluate(() => { (window as { release?: boolean }).release = true; });
    const after = await settled(page, (p) => p.updatedAt > 1);
    check("finished before the database answered: progress kept and the reward added", !!kept(after) && after.coins === COINS + 40, after);
  });

const failingRead = () =>
  player("unreadable profile", async (page) => {
    await page.addInitScript(() => {
      const get = IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get = function (key) {
        if (this.name === "profile" && !(window as { healed?: boolean }).healed) throw new DOMException("Connection lost", "UnknownError");
        return get.call(this, key);
      };
    });
    const warning = page.getByRole("alert").filter({ hasText: /can't be read/ });
    await page.goto(`/openings/${opening.id}/`);
    await finishOpening(page, opening);
    await page.waitForTimeout(800);
    check("the player is told that nothing is being saved and the old progress still exists", await warning.filter({ hasText: /still on this device/ }).isVisible());
    check("the profile can't be read: it is not overwritten", isDeepStrictEqual(profileOf(await stored(page)), before), profileOf(await stored(page)));
    await page.evaluate(() => { (window as { healed?: boolean }).healed = true; });
    await leaveAndBuy("Leave the trainer")(page);
    const after = await settled(page, (p) => p.updatedAt > 1);
    check("the profile can be read again: progress kept", !!kept(after), after);
    check("the warning goes away", !(await warning.count()));
  });

/** A lesson finished while the profile can't be read must not be ticked off without its reward. */
const lessonWhileUnread = () =>
  player("lesson while unreadable", async (page) => {
    await page.addInitScript(() => {
      const get = IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get = function (key) {
        if (this.name === "profile") throw new DOMException("Connection lost", "UnknownError");
        return get.call(this, key);
      };
    });
    await page.goto("/academy/how-pieces-move/"); // the one lesson an unread profile leaves open
    await page.evaluate(() => new Promise((done) => { const open = indexedDB.open("tabiya"); open.onsuccess = () => { const tx = open.result.transaction("lessonProgress", "readwrite"); tx.objectStore("lessonProgress").delete("how-pieces-move"); tx.oncomplete = () => { open.result.close(); done(0); }; }; }));
    await page.reload();
    await playLesson(page, "how-pieces-move");
    await page.waitForTimeout(500);
    check("a lesson finished while the profile can't be read can be done again for its XP", !(await stored(page)).tables.lessonProgress.some((l) => l.lessonId === "how-pieces-move"));
  });

/** Storage refuses the lesson but takes the profile. */
const lostLesson = () =>
  player("lesson that can't be saved", async (page) => {
    await page.addInitScript(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === "lessonProgress" && !(window as { healed?: boolean }).healed) throw new DOMException("No space left", "QuotaExceededError");
        return put.apply(this, args);
      };
    });
    await page.goto(`/academy/${lesson}/`);
    await playLesson(page, lesson);
    await page.getByRole("link", { name: "Map" }).click();
    const warning = page.getByRole("alert").filter({ hasText: /can't be saved/ });
    await warning.waitFor({ timeout: 2_000 }).catch(() => {});
    check("a lesson that couldn't be saved is reported", await warning.isVisible());
    await page.evaluate(() => { (window as { healed?: boolean }).healed = true; });
    await buyHints(page);
    await page.waitForTimeout(300);
    check("the lesson is saved as soon as storage works again", (await stored(page)).tables.lessonProgress.some((l) => l.lessonId === lesson));
    check("only then does the warning go away", !(await warning.count()));
  });

/* ---------- the game open twice ---------- */

const twoTabs = () =>
  player("two tabs", async (page, context) => {
    const second = await context.newPage();
    await Promise.all([page.goto("/profile/"), second.goto("/profile/")]);
    await Promise.all([page, second].map((p) => p.getByRole("heading", { name: "Your matches" }).waitFor()));
    await buyHints(second);
    await settled(second, (p) => p.coins === COINS - 25);
    await buyHints(page);
    const after = await settled(page, (p) => p.coins === COINS - 50);
    check("two tabs: what one earns or spends, the other doesn't undo", after.coins === COINS - 50, after);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await second.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await second.waitForTimeout(300);
    check("two tabs: coming back to a tab shows the current coins", (await second.getByRole("button", { name: "Open shop" }).innerText()).includes("1,260"), await second.getByRole("button", { name: "Open shop" }).innerText());
  });

/* ---------- 3. export, reset, import ---------- */

// Every key the source code names, so a new one can't be left out of the backup.
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : join(dir, f.name)));
const KEYS = files("src").map((f) => readFileSync(f, "utf8")).filter((s) => s.includes("localStorage"))
  .flatMap((s) => [...s.matchAll(/const \w*KEY = "([^"]+)"/g)].map((m) => m[1]));
const DEVICE: Record<string, string> = {
  "tabiya-theme": "dark", "rang-sound": "off", "rang-sound-mig": "1", "rang-volume": "0.25", "rang-music": "off", "rang-music-volume": "0.6", "rang-haptics": "off", "rang-font": "plain",
};
const PERSONAL: Record<string, string> = {
  "rang-onboarded": "1", "rang-celeb-seeded": "1", "rang-seen-level": "99", "rang-seen-streak": todayKey(), "rang-daily-puzzle": "2026-12-01",
  "rang-seen-pieces": JSON.stringify({ pawn: true, knight: true, bishop: true, rook: true, queen: true, king: true }),
  "rang-player-name": "Noor", "rang-player-piece": "knight", "rang-player-side": "black", "rang-player-color": "green", "rang-player-title": "strategist", "rang-coach": "off", "rang-lesson-at": "captures:2",
  "rang-friend": "hare", "rang-sky": "kite", "rang-burst": "petals",
  "rang-board-skin": "gold", "rang-piece-set": "frost", "rang-openings-learned": JSON.stringify({ italian: true }), "rang-openings-srs": JSON.stringify({ italian: { id: "italian", box: 2, dueAt: 4e12 } }),
};
const ALL_TABLES = {
  ...RICH,
  kv: [{ key: "activeGamePgn", value: "1. e4 e5" }, { key: "activeMatch", value: { pgn: "1. d4 d5", opponentId: "pip", userColor: "w", helped: 1, startedAt: 5 } }],
  dailyTraining: [{ date: "2026-12-01", academyTaskDone: true, puzzleTaskDone: true, playTaskDone: true, bonusClaimed: true, completedAt: 5, updatedAt: 5 }],
  rewardClaims: ["tier0-mid", "days-3", "days-7"].map((id) => ({ id, xpAwarded: 60, claimedAt: 5 })),
  reviewState: [{ id: "b03", box: 1, dueAt: 9 }],
};
const settings = (page: Page) => page.getByRole("button", { name: "Settings", exact: true }).first().click();
const importFile = async (page: Page, content: unknown) => {
  await page.locator('input[type="file"]').setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(typeof content === "string" ? content : JSON.stringify(content)) });
  if (typeof content !== "string") await page.getByRole("button", { name: "Replace it" }).click();
};
const reloaded = (page: Page) => page.waitForEvent("load");

const roundTrip = () =>
  player("backup", async (page) => {
    check("a sample value for every key in the source code", isDeepStrictEqual([...KEYS].sort(), Object.keys({ ...DEVICE, ...PERSONAL }).sort()), KEYS);
    await page.evaluate((local) => { localStorage.clear(); for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v); }, { ...DEVICE, ...PERSONAL });
    await page.goto("/");
    const original = await stored(page);

    await settings(page);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export" }).click()]);
    const backup = JSON.parse(readFileSync(await download.path(), "utf8"));
    check("the backup is called pawnquest-backup", /^pawnquest-backup-\d{4}-\d\d-\d\d\.json$/.test(download.suggestedFilename()), download.suggestedFilename());

    await page.getByRole("button", { name: /Reset/ }).click();
    await Promise.all([reloaded(page), page.getByRole("button", { name: "Erase everything" }).click()]);
    await page.getByRole("button", { name: /Skip/ }).waitFor();
    const empty = await stored(page);
    check("a reset clears every table", Object.values(empty.tables).every((rows) => rows.length === 0), Object.entries(empty.tables).filter(([, rows]) => rows.length));
    const elsewhere = await browser.newContext({ baseURL: server.url });
    const newcomer = await elsewhere.newPage();
    await newcomer.goto("/");
    await newcomer.waitForFunction(() => localStorage.getItem("rang-celeb-seeded"));
    const firstLaunch = (await stored(newcomer)).local;
    await elsewhere.close();
    check("after a reset the app is as on first launch, plus the device's own settings", isDeepStrictEqual(empty.local, { ...firstLaunch, ...DEVICE }), [empty.local, firstLaunch]);

    await page.getByRole("button", { name: /Skip/ }).click();
    await settings(page);
    const atReset = await stored(page);
    for (const [what, file] of [
      ["not JSON", "{"],
      ["another app's file", { ...backup, app: "other" }],
      ["a file from a newer version", { ...backup, version: 99 }],
      ["a file with a broken number", { ...backup, tables: { ...backup.tables, profile: [{ ...backup.tables.profile?.[0], xp: "lots" }] } }],
      ["a file with a row that has no key", { ...backup, tables: { ...backup.tables, lessonProgress: [{ stars: 3 }] } }],
      ["a file with settings that are not text", { ...backup, settings: { "rang-player-name": { evil: 1 } } }],
    ] as const) {
      await importFile(page, file);
      await page.getByRole("dialog").getByRole("status").filter({ hasText: /isn't|can't|newer|failed/i }).waitFor();
      check(`${what} is refused and changes nothing`, isDeepStrictEqual(await stored(page), atReset));
    }

    await Promise.all([reloaded(page), importFile(page, { ...backup, settings: { ...backup.settings, "not-ours": "x" } })]);
    await page.getByRole("button", { name: "Settings", exact: true }).first().waitFor();
    const restored = await stored(page);
    for (const [name, rows] of Object.entries(original.tables)) check(`import restores ${name} (${rows.length} rows)`, same(restored.tables[name], rows), restored.tables[name]);
    const lost = KEYS.filter((k) => restored.local[k] !== original.local[k]);
    check(`import restores all ${KEYS.length} settings`, lost.length === 0, lost);
    check("import writes no key that isn't the app's", !("not-ours" in restored.local));

    // A file from before settings were part of the backup.
    const { settings: _, ...v1 } = { ...backup, version: 1, tables: { ...backup.tables, profile: [{ ...backup.tables.profile[0], xp: 77 }] } };
    void _;
    delete v1.tables.reviewState; // the first backups (June 2026) had eight tables
    await settings(page);
    await Promise.all([reloaded(page), importFile(page, v1)]);
    await page.getByRole("button", { name: "Settings", exact: true }).first().waitFor();
    const old = await stored(page);
    check("a version 1 backup still imports and leaves name and openings alone", profileOf(old).xp === 77 && old.local["rang-player-name"] === "Noor" && old.local["rang-openings-learned"] === PERSONAL["rang-openings-learned"], [profileOf(old), old.local]);
  }, { rows: ALL_TABLES, returning: false });

const sharedBackup = () =>
  player("backup on a phone", async (page) => {
    await page.addInitScript(() => {
      const w = window as unknown as { shared?: string; no?: string };
      navigator.canShare = () => true;
      navigator.share = async (data) => {
        if (w.no) throw new DOMException("no", w.no);
        w.shared = await data!.files![0].text();
      };
    });
    await page.goto("/profile/");
    await settings(page);
    await page.evaluate(() => { (window as { no?: string }).no = "AbortError"; });
    await page.getByRole("button", { name: "Export" }).click();
    await page.waitForTimeout(500);
    check("phone: closing the share sheet is not reported as saved", !(await page.getByText(/saved/i).filter({ hasText: /backup/i }).count()));
    await page.evaluate(() => { (window as { no?: string }).no = "NotAllowedError"; });
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 5_000 }).catch(() => null), page.getByRole("button", { name: "Export" }).click()]);
    check("phone: when the share sheet is refused, the backup comes as a download", !!download && JSON.parse(readFileSync(await download.path(), "utf8")).tables.profile[0].xp === before.xp);
    await page.evaluate(() => { (window as { no?: string }).no = undefined; });
    await page.getByRole("button", { name: "Export" }).click();
    const told = page.getByRole("dialog").getByRole("status").filter({ hasText: /backup/i });
    await told.waitFor();
    check("phone: the share sheet keeps to itself what became of the file, so nobody claims that it is saved", !/saved/i.test(await told.innerText()), await told.innerText());
    const shared = JSON.parse(await page.evaluate(() => (window as { shared?: string }).shared ?? "null"));
    check("phone: the share sheet gets the backup file", shared?.tables?.profile?.[0]?.xp === before.xp, shared);
  }, { options: { hasTouch: true, isMobile: true } });

/** On every simulated iPhone and iPad the share sheet of the web view refused the file, so the app opens its own. */
const appBackup = () =>
  player("backup in the app", async (page, context) => {
    let sheet = "fails";
    const got: { name: string; text: string }[] = [];
    await context.exposeFunction("shareSheet", (name: string, text: string) => {
      if (sheet === "fails") throw new Error("no share sheet");
      if (sheet === "is used") got.push({ name, text });
      return sheet === "is used";
    });
    await page.addInitScript(inTheApp);
    await page.goto("/profile/");
    await settings(page);
    const said = async (what: string) => {
      sheet = what;
      await page.getByRole("button", { name: "Export" }).click();
      return page.getByRole("dialog").getByRole("status").innerText();
    };
    const failed = await said("fails"), closed = await said("is closed"), used = await said("is used");
    check("app without a share sheet: no backup is not reported as a backup", /Couldn't create/.test(failed), failed);
    check("app: closing the share sheet is not reported as a backup", closed === "No backup made.", closed);
    check("app: its own share sheet gets everything, in a file with a name of its own", got.length === 1 && /^pawnquest-backup-[\d-]{10}\.json$/.test(got[0].name) && JSON.parse(got[0].text).tables.profile[0].xp === before.xp, got);
    check("app: nobody claims that the file has arrived", /handed over/.test(used) && !/saved/i.test(used), used);
    const all = await page.getByRole("dialog").innerText();
    check("the app speaks of no browser and no home screen", /Reset/.test(all) && !/Safari|home screen/i.test(all), all);
  });

/** The app's own folder is played by `folder`: iOS doesn't touch it when it empties the web view's storage. */
const emptied = () =>
  player("storage emptied by the phone", async (page, context) => {
    let folder = "", loads = 0;
    await context.exposeFunction("appFolder", (text: string | null) => (text === null ? folder : (folder = text)));
    await page.addInitScript(inTheApp);
    await page.evaluate(() => { localStorage.setItem("rang-onboarded", "1"); localStorage.setItem("rang-player-name", "Noor"); });
    await page.goto("/profile/");
    await buyHints(page);
    for (let i = 0; !folder && i < 50; i++) await page.waitForTimeout(100);
    const had = await stored(page);
    const copy = JSON.parse(folder || "null");
    check("the app keeps a copy of everything outside the web view", !!copy && Object.entries(had.tables).every(([name, rows]) => same(copy.tables[name], rows)) && isDeepStrictEqual(copy.settings, had.local), copy);

    await page.goto("/icon-192.png"); // same origin, no app code
    await page.evaluate(async () => {
      localStorage.clear();
      await new Promise((done) => { const gone = indexedDB.deleteDatabase("tabiya"); gone.onsuccess = gone.onerror = done; });
    });
    await page.goto("/profile/");
    await page.getByText(`A run of ${before.streak} days`).waitFor();
    const back = await stored(page);
    check("an emptied web view: progress, name and settings are back at the next start", Object.entries(had.tables).every(([name, rows]) => same(back.tables[name], rows)) && Object.entries(had.local).every(([key, value]) => back.local[key] === value), back);

    await settings(page);
    await page.getByRole("button", { name: /Reset/ }).click();
    await Promise.all([reloaded(page), page.getByRole("button", { name: "Erase everything" }).click()]);
    page.on("load", () => loads++);
    await page.goto("/");
    await page.getByRole("button", { name: /Skip/ }).waitFor();
    await page.waitForTimeout(1_000);
    const erased = await stored(page);
    check("what the player has erased doesn't come back, and the page doesn't load in circles", erased.tables.profile.length === 0 && !erased.local["rang-player-name"] && !folder.includes("Noor") && loads === 1, [erased.tables.profile, erased.local, loads]);
  }, { returning: false });

/* ---------- 4. databases as earlier versions left them ---------- */

const SHIPPED: Record<string, string> = {
  kv: "key", profile: "id", lessonProgress: "lessonId", puzzleAttempts: "++id, puzzleId, attemptedAt",
  bossResults: "bossId, tier", dailyTraining: "date", rewardClaims: "id", matches: "++id, finishedAt",
};
const TABLES_IN = [0, 1, 3, 4, 6, 7, 8]; // how many of these tables version 1, 2, 3… had
const { xp, streak, lastActiveDate, updatedAt } = before;
const OLD_PROFILE = [
  null, null,
  { id: "me", xp, streak, lastActiveDate, updatedAt },
  { id: "me", xp, streak, lastActiveDate, updatedAt, puzzleRating: 742 },
  { id: "me", xp, streak, lastActiveDate, updatedAt, puzzleRating: 742 },
  { id: "me", xp, streak, lastActiveDate, updatedAt, puzzleRating: 742 },
  { id: "me", xp, streak, lastActiveDate, updatedAt, puzzleRating: 742, playRating: 560 },
];
const upgrades = [1, 2, 3, 4, 5, 6].map((version) => () =>
  player(`version ${version}`, async (page) => {
    const names = Object.keys(SHIPPED).slice(0, TABLES_IN[version]);
    const rows: Record<string, object[]> = Object.fromEntries(names.map((n) => [n, n === "profile" ? [OLD_PROFILE[version]!] : ALL_TABLES[n as keyof typeof ALL_TABLES].map((r, i) => (SHIPPED[n].startsWith("++") ? { ...r, id: i + 1 } : r))]));
    await page.goto("/icon-192.png"); // same origin, no app code, so the database is made by hand
    await page.evaluate(async ({ version, schema, rows }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open("tabiya", version * 10); // Dexie stores its version times ten
        open.onupgradeneeded = () => {
          for (const [name, spec] of schema) {
            const [key, ...indexes] = spec.split(", ");
            const store = open.result.createObjectStore(name, { keyPath: key.replace("++", ""), autoIncrement: key.startsWith("++") });
            for (const index of indexes) store.createIndex(index, index);
          }
        };
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      const tx = db.transaction(Object.keys(rows), "readwrite");
      for (const [name, list] of Object.entries(rows)) for (const row of list) tx.objectStore(name).put(row);
      await new Promise((resolve) => { tx.oncomplete = resolve; });
      db.close();
    }, { version, schema: names.map((n) => [n, SHIPPED[n]]), rows });

    await page.goto("/profile/");
    await page.getByRole("heading", { name: "Your matches" }).waitFor();
    await page.waitForTimeout(300);
    const now = await stored(page);
    check(`version ${version} opens as version 7`, now.version === 70, now.version);
    check(`version ${version}: every row kept in ${names.join(", ")}`, names.every((n) => same(now.tables[n], rows[n])), names.filter((n) => !same(now.tables[n], rows[n])).map((n) => [n, now.tables[n], rows[n]]));
    if (version > 1) {
      await page.goto("/puzzles/?daily=1");
      await solve(page, today(OLD_PROFILE[version]?.puzzleRating).line);
      const p = await settled(page, (q) => q.updatedAt > 1);
      check(`version ${version}: the next reward adds to the old progress`, p.xp > xp && p.streak === streak && p.coins >= 20, p);
    }
  }, { rows: null }));

/* ---------- run, six players at a time ---------- */

const queue = [...visits, slowRead, failingRead, lessonWhileUnread, lostLesson, twoTabs, roundTrip, sharedBackup, appBackup, emptied, ...upgrades];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await queue.shift()!(); }));
await browser.close();
server.close();
console.log(failed ? `\nFAILED: ${failed} of ${passed + failed}` : `\nPASSED: ${passed} of ${passed}`);
process.exit(failed ? 1 : 0);
