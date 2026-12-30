"use client";

import { useSyncExternalStore } from "react";
import { ac } from "./sound";

/**
 * Ambient background music, off by default. It plays through Web Audio like the sounds: an iPhone ignores the
 * loudness of an audio element, plays it with the silent switch on, and stops the player's own music for it.
 */
const ON_KEY = "rang-music";
const VOL_KEY = "rang-music-volume";
const DEFAULT_VOLUME = 0.3;
const SRC = "/audio/ambient.wav";

const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function subscribe(cb: () => void) { listeners.add(cb); return () => listeners.delete(cb); }

export function isMusicOn(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(ON_KEY) === "on"; // default OFF
}

export function getMusicVolume(): number {
  if (typeof localStorage === "undefined") return DEFAULT_VOLUME;
  const raw = localStorage.getItem(VOL_KEY);
  if (raw === null) return DEFAULT_VOLUME;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 && v <= 1 ? v : DEFAULT_VOLUME;
}

let tune: Promise<AudioBuffer> | null = null;
let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

/** Starts the tune if it is wanted. Before the first tap it waits, together with the sounds. */
export async function playMusic(): Promise<void> {
  const c = isMusicOn() ? ac() : null;
  if (!c) return;
  try {
    const buffer = await (tune ??= fetch(SRC).then((file) => file.arrayBuffer()).then((data) => c.decodeAudioData(data)));
    if (!isMusicOn() || playing) return; // switched off again, or on twice, meanwhile
    const gain = c.createGain();
    gain.gain.value = getMusicVolume();
    gain.connect(c.destination);
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
    playing = { source, gain };
  } catch {
    tune = null; // no network: the next try may have one
  }
}

export function pauseMusic(): void {
  playing?.source.stop();
  playing?.gain.disconnect();
  playing = null;
}

export function setMusicOn(on: boolean): void {
  try { localStorage.setItem(ON_KEY, on ? "on" : "off"); } catch { /* ignore */ }
  if (on) void playMusic(); else pauseMusic();
  emit();
}

export function setMusicVolume(v: number): void {
  const clamped = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(VOL_KEY, String(clamped)); } catch { /* ignore */ }
  if (playing) playing.gain.gain.value = clamped;
  emit();
}

export function useMusicOn(): boolean {
  return useSyncExternalStore(subscribe, isMusicOn, () => false);
}
export function useMusicVolume(): number {
  return useSyncExternalStore(subscribe, getMusicVolume, () => DEFAULT_VOLUME);
}
