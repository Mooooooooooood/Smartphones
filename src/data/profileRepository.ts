import { getDb, save, type LessonProgressRow, type ProfileRow } from "./db";

/** Null for a new player. Rejects when storage can't be read, because the two must not look the same. */
export async function loadProfile(): Promise<ProfileRow | null> {
  return (await getDb().profile.get("me")) ?? null;
}

export const saveProfile = (row: ProfileRow) => save(() => getDb().profile.put(row));

export async function loadLessonProgress(): Promise<LessonProgressRow[]> {
  try {
    return await getDb().lessonProgress.toArray();
  } catch {
    /* storage unavailable */
    return [];
  }
}

export const saveLessonProgress = (row: LessonProgressRow) => save(() => getDb().lessonProgress.put(row));
