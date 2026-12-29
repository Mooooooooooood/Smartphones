import { getDb, type LessonProgressRow, type ProfileRow } from "./db";

/** Null for a new player. Rejects when storage can't be read, because the two must not look the same. */
export async function loadProfile(): Promise<ProfileRow | null> {
  return (await getDb().profile.get("me")) ?? null;
}

/** False when storage is unavailable. */
export async function saveProfile(p: ProfileRow): Promise<boolean> {
  try {
    await getDb().profile.put(p);
    return true;
  } catch {
    return false;
  }
}

export async function loadLessonProgress(): Promise<LessonProgressRow[]> {
  try {
    return await getDb().lessonProgress.toArray();
  } catch {
    /* storage unavailable */
    return [];
  }
}

export async function saveLessonProgress(row: LessonProgressRow): Promise<void> {
  try {
    await getDb().lessonProgress.put(row);
  } catch {
    /* storage unavailable */
  }
}
