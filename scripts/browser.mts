/** Shared by the browser checks: a server for the exported app and a Chromium to open it with. */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { chromium, type BrowserContext, type LaunchOptions, type Page } from "playwright";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".png": "image/png", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".wav": "audio/wav", ".woff2": "font/woff2",
};

/** Serve `out/` the way the iOS shell does: plain files, folders fall back to index.html. */
export async function serveOut(root = "out") {
  if (!existsSync(join(root, "index.html"))) throw new Error("No export found. Run `npm run build:static` first.");
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
    let file = join(root, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    const found = existsSync(file);
    if (!found) file = join(root, "404.html");
    res.writeHead(found ? 200 : 404, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => { server.close(); server.closeAllConnections(); },
    /** From now on take every request and never answer, like a phone with bars but no internet. */
    goSilent: () => { server.removeAllListeners("request").on("request", () => {}); },
  };
}

// The cloud container ships its own Chromium; elsewhere Playwright's own download is used.
const PREINSTALLED = "/opt/pw-browsers/chromium";
export const launch = (options: LaunchOptions = {}) =>
  chromium.launch({
    executablePath: process.env.PW_CHROMIUM ?? (existsSync(PREINSTALLED) ? PREINSTALLED : undefined),
    args: ["--no-sandbox"],
    ...options,
  });

/** Skip the first-run dialog and keep the page silent. */
export const returningPlayer = (context: BrowserContext) =>
  context.addInitScript(() => {
    if (origin === "null") return; // a new tab's blank page has no storage
    localStorage.setItem("rang-onboarded", "1");
    localStorage.setItem("rang-sound", "off");
    localStorage.setItem("rang-sound-mig", "1");
  });

/** Write rows straight into the app's database. The page must be on Home. */
export async function seed(page: Page, tables: Record<string, object[]>) {
  // Home leaves this mark once it has read what is stored. Earlier it would read half of the old rows and half of the new ones.
  await page.waitForFunction(() => localStorage.getItem("rang-celeb-seeded"));
  await page.evaluate(async (tables) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("tabiya");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction(Object.keys(tables), "readwrite");
    for (const [name, rows] of Object.entries(tables)) for (const row of rows) tx.objectStore(name).put(row);
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    db.close();
    localStorage.removeItem("rang-celeb-seeded"); // take the new standing as already celebrated
  }, tables);
}

export interface Stored { version: number; tables: Record<string, Record<string, unknown>[]>; local: Record<string, string> }
/** Everything the browser keeps for the player. */
export const stored = (page: Page): Promise<Stored> =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("tabiya");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tables: Record<string, Record<string, unknown>[]> = {};
    for (const name of db.objectStoreNames)
      tables[name] = await new Promise((resolve) => {
        const all = db.transaction(name).objectStore(name).getAll();
        all.onsuccess = () => resolve(all.result);
      });
    const version = db.version;
    db.close();
    return { version, tables, local: { ...localStorage } };
  });

/** Init script: the page finds what Apple's web view and Capacitor put into it in the iPhone app. Vibrations go to `felt.buzz`, if a check keeps one, the copy of the progress to `appFolder`, if a check plays the app's own folder, and a backup to `shareSheet`, which says whether the player has used it. */
export function inTheApp() {
  const w = window as unknown as { felt?: { buzz: unknown[] }; appFolder?: (text: string | null) => Promise<string>; shareSheet?: (name: string, text: string) => Promise<boolean> };
  const promises = (...names: string[]) => names.map((name) => ({ name, rtype: "promise" }));
  Object.assign(window, {
    webkit: { messageHandlers: { bridge: {} } },
    Capacitor: {
      isNativePlatform: () => true,
      PluginHeaders: [{ name: "Haptics", methods: promises("impact") }, { name: "ProgressCopy", methods: promises("write", "read", "share") }],
      nativePromise: async (plugin: string, method: string, options?: { style?: string; name?: string; text?: string }) => {
        if (method === "share") return { done: await w.shareSheet!(options!.name!, options!.text!) };
        if (plugin === "ProgressCopy") return { text: (await w.appFolder?.(options?.text ?? null)) ?? "" };
        w.felt?.buzz.push(options?.style);
      },
    },
  });
}
