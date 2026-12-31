/** Pure backup schema + validation (no IndexedDB) so it can be unit-tested. */

export const BACKUP_APP = "tabiya";
/** 1: tables. 2: + settings. */
export const BACKUP_VERSION = 2;

/** The app's own local storage keys: name, avatar, openings progress, preferences. */
export const isAppKey = (key: string) => /^(rang|tabiya)-/.test(key);
/** Preferences of the device rather than the player. */
export const DEVICE_KEYS = ["tabiya-theme", "rang-sound", "rang-sound-mig", "rang-volume", "rang-music", "rang-music-volume", "rang-haptics", "rang-font"];

export const BACKUP_TABLES = [
  "kv",
  "profile",
  "lessonProgress",
  "puzzleAttempts",
  "bossResults",
  "dailyTraining",
  "rewardClaims",
  "matches",
  "reviewState",
] as const;

export type BackupTable = (typeof BACKUP_TABLES)[number];

export interface BackupData {
  app: string;
  version: number;
  exportedAt: number;
  tables: Record<BackupTable, unknown[]>; // the first backups have no reviewState
  /** Local storage, key by key. Missing in version 1. */
  settings?: Record<string, string>;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const PROFILE_NUMBERS = ["xp", "streak", "puzzleRating", "bestPuzzleRating", "playRating", "coins"];

/** Right app, a known version, rows in every table, and no profile that would break the app. */
export function validateBackup(obj: unknown): obj is BackupData {
  if (!isObject(obj) || obj.app !== BACKUP_APP || !isObject(obj.tables)) return false;
  if (typeof obj.version !== "number" || obj.version > BACKUP_VERSION) return false;
  if (obj.settings !== undefined && !(isObject(obj.settings) && Object.values(obj.settings).every((v) => typeof v === "string"))) return false;
  const tables: Record<string, unknown> = { reviewState: [], ...obj.tables };
  if (!BACKUP_TABLES.every((name) => Array.isArray(tables[name]) && (tables[name] as unknown[]).every(isObject))) return false;
  return (tables.profile as Record<string, unknown>[]).every((p) => PROFILE_NUMBERS.every((n) => p[n] === undefined || Number.isFinite(p[n])));
}
