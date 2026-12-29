import { getDb, save, type RewardClaimRow } from "./db";

export async function loadRewardClaims(): Promise<RewardClaimRow[]> {
  try {
    return await getDb().rewardClaims.toArray();
  } catch {
    return [];
  }
}

export const saveRewardClaim = (row: RewardClaimRow) => save(() => getDb().rewardClaims.put(row));
