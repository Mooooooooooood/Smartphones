import { getDb, save, type ReviewCardRow } from "./db";

export async function loadReviewCards(): Promise<ReviewCardRow[]> {
  try {
    return await getDb().reviewState.toArray();
  } catch {
    return [];
  }
}

export const saveReviewCard = (row: ReviewCardRow) => save(() => getDb().reviewState.put(row));
