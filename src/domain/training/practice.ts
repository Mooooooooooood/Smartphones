/** How long one sits at it: the small game after a lesson, the day's training, a trial. */
import { some } from "@/domain/academy/drills";
import type { Task } from "./task";

/** Right ones since the last miss. */
export const inARow = (tries: boolean[]) => tries.length - 1 - tries.lastIndexOf(false);
/** So many in a row win a small game, one when it is a whole ending. Twice as many tasks without that, and it is time for a rest. */
export const toWin = (task: Task) => (task.kind === "win" && !task.only ? 1 : 3);

/** Two tasks for each of the five skills that have waited longest, every skill once before the second round. */
export const training = (due: string[]) => [...due.slice(0, 5), ...due.slice(0, 5)];

/** So many tasks, one try each, and so many right to pass. */
export const TRIAL = { tasks: 10, pass: 8 };
/** Which lessons they come from: every one of the world, some of them twice. */
export const trial = (lessons: string[], random: () => number) => some(random, [...lessons, ...some(random, lessons, TRIAL.tasks - lessons.length)]);
