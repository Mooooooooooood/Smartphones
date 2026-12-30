"use client";

import { useSyncExternalStore } from "react";
import type { Sfx } from "@/lib/sound";

/**
 * Optional haptic feedback via navigator.vibrate. Fails silently where
 * unsupported (e.g. iOS Safari). On by default; toggleable in Settings.
 */
const KEY = "rang-haptics";
const listeners = new Set<() => void>();

export function hapticsSupported(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

export function isHapticsOn(): boolean {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(KEY) !== "off";
}

export function setHapticsOn(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

export function useHapticsOn(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    isHapticsOn,
    () => true,
  );
}

/** Vibration pattern (ms) per moment, exported for tests. A coin or a tap barely ticks, checkmate rolls. */
export const HAPTIC_PATTERNS: Record<Sfx, number | number[]> = {
  tap: 8,
  move: 12,
  capture: 28,
  check: [14, 50, 22],
  mate: [40, 60, 24, 50, 24, 50, 60],
  crown: [10, 30, 10, 30, 30],
  correct: [12, 40, 12],
  wrong: [30, 40, 30],
  coin: 10,
  chest: [10, 30, 10, 30, 25],
  streak: [8, 20, 12, 20, 16, 20, 24],
  level: [12, 40, 12, 40, 12, 40, 50],
  win: [20, 50, 20, 50, 40],
  lose: [30, 80, 20],
  draw: [16, 60, 16],
};

/** Fire a haptic if supported and enabled. */
export function vibrate(event: Sfx): void {
  if (!hapticsSupported() || !isHapticsOn()) return;
  if (navigator.userActivation?.hasBeenActive === false) return; // browsers refuse it, loudly, before the first tap
  try {
    navigator.vibrate(HAPTIC_PATTERNS[event]);
  } catch {
    /* ignore */
  }
}
