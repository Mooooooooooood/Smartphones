import { isNative } from "@/lib/native";
import { getDb } from "./db";
import { BACKUP_APP, BACKUP_VERSION, BACKUP_TABLES, DEVICE_KEYS, isAppKey, validateBackup, type BackupData } from "./backupSchema";

const appKeys = () => Object.keys(localStorage).filter(isAppKey);

/** Every table and every setting as one portable JSON file. */
export async function exportAll(): Promise<BackupData> {
  const db = getDb();
  const tables = {} as BackupData["tables"];
  for (const name of BACKUP_TABLES) {
    tables[name] = await db.table(name).toArray();
  }
  const settings = Object.fromEntries(appKeys().map((key) => [key, localStorage.getItem(key)!]));
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: Date.now(), tables, settings };
}

/** Replace local data with a validated backup. Throws, and changes nothing, on a file it can't use. */
export async function importAll(data: unknown): Promise<void> {
  if ((data as BackupData | null)?.app === BACKUP_APP && (data as BackupData).version > BACKUP_VERSION) {
    throw new Error("This backup comes from a newer Pawnquest. Update the app first.");
  }
  const invalid = new Error("That file isn't a valid Pawnquest backup. Nothing was changed.");
  if (!validateBackup(data)) throw invalid;
  const db = getDb();
  try {
    await db.transaction("rw", [...BACKUP_TABLES], async () => {
      for (const name of BACKUP_TABLES) {
        await db.table(name).clear();
        await db.table(name).bulkPut(data.tables[name] ?? []);
      }
    });
  } catch {
    throw invalid; // a row the database refuses rolls everything back
  }
  if (!data.settings) return; // version 1 files hold tables only
  for (const key of appKeys()) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(data.settings)) if (isAppKey(key)) localStorage.setItem(key, value);
}

/** Clear everything about the player (irreversible). The device's own preferences stay. */
export async function resetAll(): Promise<void> {
  const db = getDb();
  await db.transaction("rw", [...BACKUP_TABLES], async () => {
    for (const name of BACKUP_TABLES) await db.table(name).clear();
  });
  for (const key of appKeys()) if (!DEVICE_KEYS.includes(key)) localStorage.removeItem(key);
}

/* iOS may empty what a web view keeps when the phone runs out of space (https://capacitorjs.com/docs/guides/storage).
   So the iPhone app has a copy in a file of its own, written by ProgressCopyPlugin in ios/App/App/CapacitorView.swift. */
interface ProgressCopy {
  write(o: { text: string }): Promise<void>;
  read(): Promise<{ text: string }>;
  share(o: { name: string; text: string }): Promise<{ done: boolean }>;
}
let plugin: ProgressCopy | undefined;
const copy = async () => {
  const { registerPlugin } = await import("@capacitor/core");
  plugin ??= registerPlugin<ProgressCopy>("ProgressCopy");
  return { plugin }; // in a box: a plugin takes every name for a method of its own, also the "then" that await looks for
};

export async function saveCopy(): Promise<void> {
  if (isNative()) await (await copy()).plugin.write({ text: JSON.stringify(await exportAll()) });
}

/** Like navigator.share for one file, which Apple's web view refuses inside an app: the app opens the share sheet itself. */
export async function shareFromApp(name: string, text: string): Promise<void> {
  if (!(await (await copy()).plugin.share({ name, text })).done) throw new DOMException("closed by the player", "AbortError");
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Two seconds after the last change, when the moment that celebrates it is over. */
export function saveCopySoon(): void {
  if (!isNative()) return;
  clearTimeout(timer);
  timer = setTimeout(() => void saveCopy().catch(() => {}), 2_000);
}

/** At the start. True when the web view had been emptied and everything is back: then the page has to load again. */
export async function bringBack(): Promise<boolean> {
  if (!isNative() || (await getDb().profile.count())) return false;
  const saved = JSON.parse((await (await copy()).plugin.read()).text || "null") as BackupData | null;
  if (!saved?.tables.profile.length) return false; // a new player, or one who has erased everything
  await importAll(saved);
  return true;
}
