import { getDb, save, type BossResultRow } from "./db";

export async function loadBossResults(): Promise<BossResultRow[]> {
  try {
    return await getDb().bossResults.toArray();
  } catch {
    return [];
  }
}

export const saveBossResult = (row: BossResultRow) => save(() => getDb().bossResults.put(row));
