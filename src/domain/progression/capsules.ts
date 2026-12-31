import { ALL_LESSONS, BOSSES } from "@/content/academy";
import { PRIZES, RANKS, type Machine } from "@/content/capsules";
import { OPPONENTS } from "@/content/opponents";
import { BOX_DAYS, SKILL, type ReviewCard } from "@/domain/training/srs";

type Ids = Record<string, unknown>;
export interface Deeds {
  completed: Ids;
  cards: Record<string, ReviewCard>;
  bossCleared: Ids;
  matches: { opponentId: string; result: string }[];
}

/** The box a skill reaches when it still holds after a week's rest. */
const WEEK = BOX_DAYS.indexOf(7) + 1;
export const holds = (card: ReviewCard | undefined) => Math.max(card?.box ?? 0, card?.best ?? 0) >= WEEK;

/** One token for each finished lesson, each skill that holds, each trial and the first win over each rival: counted from the deeds, never stored. */
export const tokensEarned = ({ completed, cards, bossCleared, matches }: Deeds) =>
  ALL_LESSONS.filter((l) => completed[l.id]).length
  + ALL_LESSONS.filter((l) => holds(cards[SKILL + l.id])).length
  + BOSSES.filter((b) => bossCleared[b.id]).length
  + OPPONENTS.filter((o) => matches.some((m) => m.opponentId === o.id && m.result === "win")).length;
export const tokensLeft = (s: Deeds & { owned: Ids }) => Math.max(0, tokensEarned(s) - PRIZES.filter((p) => s.owned[p.id]).length);

/** The prizes a machine still holds. Its sign counts them and the draw picks from them. */
export const inside = (machine: Machine, owned: Ids) => machine.prizes.filter((p) => !owned[p.id]);
export const odds = (machine: Machine, owned: Ids) => RANKS.map((rank) => ({ rank, left: inside(machine, owned).filter((p) => p.rank === rank).length })).filter((o) => o.left);
/** Every capsule that is left is as likely as the next one. */
export function draw(machine: Machine, owned: Ids, random: () => number) {
  const left = inside(machine, owned);
  return left.at(Math.floor(random() * left.length));
}
