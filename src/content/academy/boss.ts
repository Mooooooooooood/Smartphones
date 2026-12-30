/** Vera's trial at the end of a world. Its tasks are made anew every time, see features/academy/BossScreen. */
export interface BossChallenge {
  id: string;
  tier: number;
  title: string;
  xpReward: number;
}

export const BOSSES: BossChallenge[] = [
  { id: "tier-0", tier: 0, title: "The Foundations trial", xpReward: 150 },
  { id: "tier-1", tier: 1, title: "The Tactics trial", xpReward: 200 },
  { id: "tier-2", tier: 2, title: "The Strategy trial", xpReward: 250 },
  { id: "tier-3", tier: 3, title: "The Endgame trial", xpReward: 300 },
];

export const bossById = (id: string) => BOSSES.find((b) => b.id === id);
