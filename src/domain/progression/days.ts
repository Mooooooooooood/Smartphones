import { todayKey } from "./leveling";

const DAY = 86_400_000;
/** A date alone is read as midnight in UTC, where every day has 24 hours. */
const daysFrom = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY;

/** So many days off in a row cost nothing. */
export const DAYS_OFF = 2;
const goesOn = (last: string | null, today: string): last is string => last !== null && daysFrom(last, today) <= DAYS_OFF + 1;

/** The run of days once something was played today. */
export const nextRun = (last: string | null, run: number, today = todayKey()) => (goesOn(last, today) ? run + (last < today ? 1 : 0) : 1);

/** The run as it stands: over when more days have passed than are free. */
export const runNow = (last: string | null, run: number, today = todayKey()) => (goesOn(last, today) ? run : 0);

export function longestRun(played: string[]) {
  let last: string | null = null, run = 0, best = 0;
  for (const day of [...played].sort()) {
    run = nextRun(last, run, day);
    last = day;
    best = Math.max(best, run);
  }
  return best;
}

/** The last days, today at the end. */
export const lastDays = (played: string[], today = todayKey(), count = 7) =>
  Array.from({ length: count }, (_, i) => {
    const day = new Date(Date.parse(today) - (count - 1 - i) * DAY);
    const date = day.toISOString().slice(0, 10);
    return { date, letter: "SMTWTFS"[day.getUTCDay()], played: played.includes(date), today: date === today };
  });

/** For days played in all. They wait to be opened, and no break takes one back. */
export const GIFTS = [
  { days: 3, coins: 30 }, { days: 7, coins: 60 }, { days: 14, coins: 100 }, { days: 30, coins: 150 },
  { days: 50, coins: 200 }, { days: 75, coins: 250 }, { days: 100, coins: 300 }, { days: 150, coins: 350 },
];
