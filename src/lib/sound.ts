"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny generated sound-effects service. No external assets — every sound is a
 * short Web Audio envelope routed through a master gain (the volume slider).
 * Sound is ON at low volume by default; the AudioContext is unlocked on the
 * first user gesture (iOS autoplay-safe) via primeOnGesture().
 */
const KEY = "rang-sound";
const VOL_KEY = "rang-volume";
const MIG_KEY = "rang-sound-mig";
const DEFAULT_VOLUME = 0.4;
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function subscribe(cb: () => void) { listeners.add(cb); return () => listeners.delete(cb); }

/**
 * One-time migration: earlier builds defaulted sound OFF and may have written
 * "off". Clear that once so returning users aren't silently muted; users who
 * deliberately mute later just re-set "off" (and the flag stays set).
 */
function migrate() {
  if (typeof localStorage === "undefined") return;
  if (localStorage.getItem(MIG_KEY)) return;
  try {
    if (localStorage.getItem(KEY) === "off") localStorage.removeItem(KEY);
    localStorage.setItem(MIG_KEY, "1");
  } catch { /* ignore */ }
}

export function isSoundOn(): boolean {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(KEY) !== "off"; // default ON
}
export function setSoundOn(on: boolean): void {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ }
  if (on) prime();
  emit();
}
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, isSoundOn, () => true);
}

export function getVolume(): number {
  if (typeof localStorage === "undefined") return DEFAULT_VOLUME;
  const raw = localStorage.getItem(VOL_KEY);
  if (raw === null) return DEFAULT_VOLUME;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 && v <= 1 ? v : DEFAULT_VOLUME;
}
export function setVolume(v: number): void {
  const clamped = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(VOL_KEY, String(clamped)); } catch { /* ignore */ }
  if (master) master.gain.value = clamped;
  emit();
}
export function useVolume(): number {
  return useSyncExternalStore(subscribe, getVolume, () => DEFAULT_VOLUME);
}

/* ---- Web Audio ---- */
type Ctx = AudioContext;
let ctx: Ctx | null = null;
let master: GainNode | null = null;

function unlockSilently(c: Ctx) {
  // A 1-sample silent buffer fully unlocks the iOS audio hardware so the very
  // next real sound is audible.
  try {
    const src = c.createBufferSource();
    src.buffer = c.createBuffer(1, 1, c.sampleRate);
    src.connect(c.destination);
    src.start(0);
  } catch { /* ignore */ }
}

/** The one audio context of the app, for the sounds and the music. */
export function ac(): Ctx | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = getVolume();
    master.connect(ctx.destination);
    unlockSilently(ctx);
  }
  if (ctx.state !== "running") { // "suspended" before the first tap, "interrupted" after a phone call
    const c = ctx;
    c.resume().then(() => unlockSilently(c)).catch(() => {});
  }
  return ctx;
}

/** Warm the context after a user gesture so later sounds are instant. */
export function prime(): void {
  ac();
}

let primed = false;
/** Phones allow sound from a tap on, and after a phone call they want another one. In the background all is silent. */
export function primeOnGesture(): void {
  if (typeof window === "undefined" || primed) return;
  primed = true;
  for (const kind of ["pointerdown", "touchend", "click", "keydown"]) window.addEventListener(kind, () => { if (ctx?.state !== "running") prime(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
}

// Register the gesture primer + run migration as soon as this module loads
// (it's imported very early via feedback.ts → PixelButton), so audio is ready
// before the first tap regardless of component mount timing.
if (typeof window !== "undefined") {
  migrate();
  primeOnGesture();
}

interface Note {
  freq: number;
  dur: number;
  type: OscillatorType | "noise";
  /** Pitch at the end, for falls and rises. */
  to?: number;
  /** Seconds after the previous note began; left out, it follows when that one ends. */
  after?: number;
  vol?: number;
}

/** Pure note list per moment, exported for tests. Wood for moves, bells for good news, nothing harsh for mistakes. */
export const SFX_NOTES = {
  tap: [{ freq: 520, dur: 0.05, type: "square", vol: 0.35 }],
  move: [{ freq: 900, dur: 0.03, type: "noise", vol: 0.7 }, { freq: 210, to: 130, dur: 0.07, type: "triangle", after: 0 }],
  capture: [{ freq: 1800, dur: 0.1, type: "noise" }, { freq: 330, to: 80, dur: 0.12, type: "square", after: 0, vol: 0.7 }, { freq: 180, to: 110, dur: 0.08, type: "triangle", after: 0.08 }],
  check: [{ freq: 740, dur: 0.07, type: "square", vol: 0.7 }, { freq: 988, dur: 0.07, type: "square", vol: 0.7 }, { freq: 740, dur: 0.12, type: "square", vol: 0.7 }],
  mate: [{ freq: 600, dur: 0.22, type: "noise" }, { freq: 140, to: 50, dur: 0.3, type: "triangle", after: 0 }, { freq: 392, dur: 0.1, type: "square", after: 0.3 }, { freq: 523, dur: 0.1, type: "square" }, { freq: 659, dur: 0.1, type: "square" }, { freq: 784, dur: 0.3, type: "square" }],
  crown: [{ freq: 523, dur: 0.07, type: "triangle" }, { freq: 784, dur: 0.07, type: "triangle" }, { freq: 1047, dur: 0.2, type: "triangle" }],
  correct: [{ freq: 660, dur: 0.09, type: "square", vol: 0.7 }, { freq: 880, dur: 0.16, type: "square", vol: 0.7 }],
  wrong: [{ freq: 220, to: 175, dur: 0.12, type: "triangle" }, { freq: 165, to: 130, dur: 0.18, type: "triangle" }],
  coin: [{ freq: 988, dur: 0.06, type: "square", vol: 0.6 }, { freq: 1319, dur: 0.2, type: "square", vol: 0.6 }],
  chest: [{ freq: 523, dur: 0.08, type: "triangle" }, { freq: 659, dur: 0.08, type: "triangle" }, { freq: 784, dur: 0.08, type: "triangle" }, { freq: 1047, dur: 0.2, type: "triangle" }],
  token: [{ freq: 1568, dur: 0.05, type: "square", vol: 0.5 }, { freq: 2093, dur: 0.1, type: "square", vol: 0.5 }, { freq: 500, dur: 0.05, type: "noise", vol: 0.6 }],
  click: [{ freq: 2600, dur: 0.02, type: "noise", vol: 0.8 }, { freq: 300, to: 180, dur: 0.03, type: "square", after: 0, vol: 0.35 }],
  // The four capsules: one note for a pawn, four for a queen.
  pawn: [{ freq: 784, dur: 0.24, type: "triangle" }],
  knight: [{ freq: 784, dur: 0.1, type: "triangle" }, { freq: 1047, dur: 0.24, type: "triangle" }],
  rook: [{ freq: 784, dur: 0.1, type: "triangle" }, { freq: 1047, dur: 0.1, type: "triangle" }, { freq: 1319, dur: 0.28, type: "triangle" }],
  queen: [{ freq: 784, dur: 0.1, type: "triangle" }, { freq: 1047, dur: 0.1, type: "triangle" }, { freq: 1319, dur: 0.1, type: "triangle" }, { freq: 1568, dur: 0.4, type: "triangle" }],
  streak: [{ freq: 400, dur: 0.25, type: "noise", vol: 0.5 }, { freq: 220, to: 880, dur: 0.25, type: "triangle", after: 0 }, { freq: 1175, dur: 0.18, type: "triangle" }],
  level: [{ freq: 392, dur: 0.09, type: "square", vol: 0.7 }, { freq: 523, dur: 0.09, type: "square", vol: 0.7 }, { freq: 659, dur: 0.09, type: "square", vol: 0.7 }, { freq: 784, dur: 0.09, type: "square", vol: 0.7 }, { freq: 1047, dur: 0.35, type: "square", vol: 0.7 }, { freq: 523, dur: 0.35, type: "triangle", after: 0 }],
  win: [{ freq: 523, dur: 0.12, type: "square", vol: 0.7 }, { freq: 523, dur: 0.06, type: "square", vol: 0.7 }, { freq: 659, dur: 0.12, type: "square", vol: 0.7 }, { freq: 784, dur: 0.12, type: "square", vol: 0.7 }, { freq: 1047, dur: 0.3, type: "square", vol: 0.7 }],
  lose: [{ freq: 392, dur: 0.16, type: "triangle" }, { freq: 330, dur: 0.16, type: "triangle" }, { freq: 262, to: 247, dur: 0.3, type: "triangle" }],
  draw: [{ freq: 392, dur: 0.14, type: "triangle" }, { freq: 440, dur: 0.14, type: "triangle" }, { freq: 392, dur: 0.24, type: "triangle" }],
} satisfies Record<string, Note[]>;
export type Sfx = keyof typeof SFX_NOTES;

let hiss: AudioBuffer | null = null;
/** Play an effect if sound is enabled. Routed through the master volume gain. */
export function playSfx(name: Sfx): void {
  if (!isSoundOn()) return;
  const c = ac();
  if (!c || !master) return;
  // Schedule slightly ahead of the (possibly just-resumed) context clock.
  let t = c.currentTime + 0.02;
  let began = t;
  for (const note of SFX_NOTES[name] as Note[]) {
    if (note.after !== undefined) t = began + note.after;
    began = t;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.85 * (note.vol ?? 1), t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur);
    let source: AudioScheduledSourceNode;
    if (note.type === "noise") {
      if (!hiss) {
        hiss = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const noise = c.createBufferSource();
      noise.buffer = hiss;
      const filter = c.createBiquadFilter();
      filter.frequency.value = note.freq;
      noise.connect(filter).connect(gain);
      source = noise;
    } else {
      const osc = c.createOscillator();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, t);
      if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, t + note.dur);
      osc.connect(gain);
      source = osc;
    }
    gain.connect(master);
    source.start(t);
    source.stop(t + note.dur + 0.02);
    t += note.dur;
  }
}
