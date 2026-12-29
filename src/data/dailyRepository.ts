import { getDb, save, type DailyTrainingRow } from "./db";

export async function loadDailyTraining(date: string): Promise<DailyTrainingRow | null> {
  try {
    return (await getDb().dailyTraining.get(date)) ?? null;
  } catch {
    return null;
  }
}

export const saveDailyTraining = (row: DailyTrainingRow) => save(() => getDb().dailyTraining.put(row));

export async function countDailyCompletions(): Promise<number> {
  try {
    const all = await getDb().dailyTraining.toArray();
    return all.filter((d) => d.completedAt !== null).length;
  } catch {
    return 0;
  }
}
