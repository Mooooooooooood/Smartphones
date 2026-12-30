import { ALL_LESSONS, TIERS, bossById, lessonsForTier, type BossChallenge, type Lesson } from "@/content/academy";

/**
 * Pure academy progression logic — no React, no persistence. The UI passes a
 * snapshot of what the player has done and asks what is unlocked / next.
 */
export interface AcademyState {
  /** Set of completed lesson ids (any tier). */
  completedLessonIds: Record<string, boolean>;
  /** Set of cleared boss ids, e.g. { "tier-0": true }. */
  bossCleared: Record<string, boolean>;
}

export type LessonStatus = "completed" | "available" | "locked";
export type BossStatus = "completed" | "ready" | "locked";

export function isLessonComplete(id: string, s: AcademyState): boolean {
  return Boolean(s.completedLessonIds[id]);
}

export function tierLessonsDone(tier: number, s: AcademyState): number {
  return lessonsForTier(tier).filter((l) => isLessonComplete(l.id, s)).length;
}

export function isTierComplete(tier: number, s: AcademyState): boolean {
  const lessons = lessonsForTier(tier);
  return lessons.length > 0 && lessons.every((l) => isLessonComplete(l.id, s));
}

export function isBossCleared(bossId: string, s: AcademyState): boolean {
  return Boolean(s.bossCleared[bossId]);
}

/** Tier 0 is always open; later tiers open once the previous tier's boss is cleared. */
export const isTierUnlocked = (tier: number, s: AcademyState) => tier <= 0 || isBossCleared(TIERS[tier - 1].boss.id, s);

/** The lessons of an open world can be taken in any order; `nextRecommended` knows the best one. */
export const lessonStatus = (lesson: Lesson, s: AcademyState): LessonStatus => (isLessonComplete(lesson.id, s) ? "completed" : isTierUnlocked(lesson.tier, s) ? "available" : "locked");

/** A trial is open as soon as its world is, so that nobody has to sit through what they already know. */
export function bossStatus(bossId: string, s: AcademyState): BossStatus {
  if (isBossCleared(bossId, s)) return "completed";
  const boss = bossById(bossId);
  return boss && isTierUnlocked(boss.tier, s) ? "ready" : "locked";
}

export type NextStepKind = "lesson" | "boss" | "done";

export interface NextStep {
  kind: NextStepKind;
  href: string;
  title: string;
  /** Short call-to-action label. */
  cta: string;
  lesson?: Lesson;
  boss?: BossChallenge;
}

/** What the player should do next: the world whose trial isn't won yet, then the lessons left out on the way. */
export function nextRecommended(s: AcademyState): NextStep {
  const world = TIERS.find((t) => !isBossCleared(t.boss.id, s));
  const lesson = (world ? lessonsForTier(world.tier) : ALL_LESSONS).find((l) => !isLessonComplete(l.id, s));
  if (lesson) return { kind: "lesson", href: `/academy/${lesson.id}`, title: lesson.title, cta: `Lesson: ${lesson.title}`, lesson };
  if (world) return { kind: "boss", href: `/academy/boss/${world.boss.id}`, title: world.boss.title, cta: world.boss.title, boss: world.boss };
  return { kind: "done", href: "/puzzles", title: "Keep training", cta: "Puzzles at your level" };
}

export interface Progress {
  done: number;
  total: number;
  pct: number;
}

export function tierProgress(tier: number, s: AcademyState): Progress {
  const total = lessonsForTier(tier).length;
  const done = tierLessonsDone(tier, s);
  return { done, total, pct: total ? done / total : 0 };
}

export function academyProgress(s: AcademyState): Progress {
  const total = ALL_LESSONS.length;
  const done = ALL_LESSONS.filter((l) => isLessonComplete(l.id, s)).length;
  return { done, total, pct: total ? done / total : 0 };
}
