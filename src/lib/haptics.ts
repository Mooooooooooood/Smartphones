"use client";

import { useSyncExternalStore } from "react";
import type { Sfx } from "@/lib/sound";
import { isNative } from "@/lib/native";

/** A small buzz for each moment: the phone's own motor in the app, navigator.vibrate in browsers that have it (iOS Safari doesn't). On by default, a switch in Settings. */
const KEY = "rang-haptics";
const listeners = new Set<() => void>();

export function hapticsSupported(): boolean {
  return typeof window !== "undefined" && (isNative() || typeof navigator.vibrate === "function");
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
  token: 10,
  click: 6,
  pawn: 14,
  knight: [10, 60, 18],
  rook: [10, 60, 14, 60, 26],
  queen: [10, 60, 14, 60, 20, 60, 45],
  streak: [8, 20, 12, 20, 16, 20, 24],
  level: [12, 40, 12, 40, 12, 40, 50],
  win: [20, 50, 20, 50, 40],
  lose: [30, 80, 20],
  draw: [16, 60, 16],
};

/** The same rhythm for a motor that knows three weights instead of lengths: [weight, milliseconds until it comes]. */
export function beats(pattern: number | number[]): ["Light" | "Medium" | "Heavy", number][] {
  let at = 0;
  return [pattern].flat().flatMap((ms, i) => {
    const from = at;
    at += ms;
    return i % 2 ? [] : [[ms < 12 ? "Light" : ms < 26 ? "Medium" : "Heavy", from]]; // every second number is a pause
  });
}

/** Fire a haptic if supported and enabled. */
export function vibrate(event: Sfx): void {
  if (!hapticsSupported() || !isHapticsOn()) return;
  if (isNative()) {
    void import("@capacitor/haptics").then(({ Haptics, ImpactStyle }) => {
      for (const [weight, after] of beats(HAPTIC_PATTERNS[event])) setTimeout(() => void Haptics.impact({ style: ImpactStyle[weight] }), after);
    });
    return;
  }
  if (navigator.userActivation?.hasBeenActive === false) return; // browsers refuse it, loudly, before the first tap
  try {
    navigator.vibrate(HAPTIC_PATTERNS[event]);
  } catch {
    /* ignore */
  }
}
