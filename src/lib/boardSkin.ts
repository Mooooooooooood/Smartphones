"use client";

import { useSyncExternalStore } from "react";

/** The board surfaces, painted in src/art/board-<id>.png, with their price in coins (0 = everybody has it, Infinity = only from a capsule). */
export const BOARD_SKINS = [
  { id: "classic", label: "Classic", price: 0 },
  { id: "grass", label: "Grass", price: 200 },
  { id: "snow", label: "Snow", price: 250 },
  { id: "gold", label: "Gold", price: 420 },
  { id: "diamond", label: "Diamond", price: 480 },
  { id: "lava", label: "Lava", price: 460 },
  { id: "void", label: "Void", price: 500 },
  { id: "picnic", label: "Picnic", price: Infinity },
  { id: "mossy", label: "Mossy Stone", price: Infinity },
  { id: "harvest", label: "Harvest", price: Infinity },
  { id: "icing", label: "Icing", price: Infinity },
  { id: "basalt", label: "Basalt", price: Infinity },
  { id: "quartz", label: "Quartz", price: Infinity },
  { id: "midnight", label: "Midnight", price: Infinity },
];

const KEY = "rang-board-skin";
const listeners = new Set<() => void>();

export function getBoardSkinId(): string {
  if (typeof localStorage === "undefined") return "classic";
  const v = localStorage.getItem(KEY);
  return BOARD_SKINS.some((s) => s.id === v) ? (v as string) : "classic";
}

export function setBoardSkinId(id: string): void {
  try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function useBoardSkinId(): string {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    getBoardSkinId,
    () => "classic",
  );
}
