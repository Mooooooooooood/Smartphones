/**
 * What comes back, and when. A missed puzzle and a learned skill each have a card in one of five boxes: a clean review
 * moves it one box on, a miss puts it back into the first. Days are calendar days, so what was missed in the evening is
 * back in the morning.
 */
export interface ReviewCard {
  id: string;
  box: number;
  dueAt: number;
  /** The highest box so far. Left out when it is the current one. */
  best?: number;
}

/** How many days a card rests in each box. */
export const BOX_DAYS = [1, 3, 7, 21, 60];
/** Cards of skills learned in the Academy: this, and the id of the lesson. */
export const SKILL = "skill:";

const inDays = (now: number, days: number) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
};

export const newCard = (id: string, now: number = Date.now()): ReviewCard => ({ id, box: 0, dueAt: inDays(now, BOX_DAYS[0]) });

export function review(card: ReviewCard, clean: boolean, now: number = Date.now()): ReviewCard {
  if (clean && !isDue(card, now)) return card; // remembering it five minutes later proves nothing
  const box = clean ? Math.min(card.box + 1, BOX_DAYS.length - 1) : 0;
  const best = Math.max(card.best ?? 0, card.box, box);
  return { id: card.id, box, dueAt: inDays(now, BOX_DAYS[box]), ...(best > box ? { best } : {}) };
}

export const isDue = (card: ReviewCard, now: number = Date.now()) => card.dueAt <= now;

type Cards = Record<string, ReviewCard>;
const isSkill = (id: string) => id.startsWith(SKILL);

/** The cards that are due, the longest waiting first; then puzzles missed before there were cards. */
export function dueIds(cards: Cards, attempted: Record<string, unknown>, solved: Record<string, unknown>, now: number = Date.now(), kind = ""): string[] {
  const due = Object.values(cards).filter((c) => isSkill(c.id) === (kind === SKILL) && isDue(c, now)).sort((a, b) => a.dueAt - b.dueAt);
  return [...due.map((c) => c.id), ...(kind ? [] : Object.keys(attempted).filter((id) => !solved[id] && !cards[id]))];
}

/** The lessons whose skill is due, the longest waiting first. */
export const dueSkills = (cards: Cards, now?: number) => dueIds(cards, {}, {}, now, SKILL).map((id) => id.slice(SKILL.length));

/** A day in words: "tomorrow", "on Friday", "on 14 February". */
export function dayOf(at: number, now: number = Date.now()): string {
  const days = Math.round((at - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  return days < 2 ? "tomorrow" : `on ${new Date(at).toLocaleDateString("en-GB", days < 7 ? { weekday: "long" } : { day: "numeric", month: "long" })}`;
}

/** When the next card is due, or null. */
export function nextDue(cards: Cards, now: number = Date.now(), kind = ""): number | null {
  const later = Object.values(cards).filter((c) => isSkill(c.id) === (kind === SKILL) && !isDue(c, now)).map((c) => c.dueAt);
  return later.length ? Math.min(...later) : null;
}

/** What stands on the map for a lesson. It grows with the reviews and never falls. */
export const STAGES = ["", "Camp", "Hut", "House", "Tower"];
export function stageOf(done: boolean, card: ReviewCard | undefined): number {
  if (!done) return 0;
  if (!card) return 1;
  const best = Math.max(card.box, card.best ?? 0);
  return best >= 4 ? 4 : best >= 2 ? 3 : 2;
}
/** How many more reviews without a miss until it grows. A tower doesn't. */
export const toGrow = (stage: number, card: ReviewCard) => (stage > 3 ? 0 : (stage - 1) * 2 - card.box);
