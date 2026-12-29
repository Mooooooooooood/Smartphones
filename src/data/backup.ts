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
