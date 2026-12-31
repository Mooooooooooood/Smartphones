import { getDb, save, type DailyTrainingRow } from "./db";

export async function loadDailyTraining(date: string): Promise<DailyTrainingRow | null> {
  try {
    return (await getDb().dailyTraining.get(date)) ?? null;
  } catch {
    return null;
  }
}

export const saveDailyTraining = (row: DailyTrainingRow) => save(() => getDb().dailyTraining.put(row));

/** Every day that something was played: one row a day. */
export async function loadDaysPlayed(): Promise<string[]> {
  try {
    return await getDb().dailyTraining.toCollection().primaryKeys();
  } catch {
    return [];
  }
}
