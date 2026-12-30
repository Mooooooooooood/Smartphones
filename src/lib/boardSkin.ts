"use client";

import { useSyncExternalStore } from "react";

export type Rarity = "epic" | "legendary";

/** A board surface. Its picture is src/art/board-<id>.png; light and dark are the colours of that picture's squares. */
export interface BoardSkin {
  id: string;
  label: string;
  light: string;
  dark: string;
  /** Shop price in coins (0 = free/default). */
  price: number;
  /** Rarity tier for premium skins (shown as a shop badge). */
  rarity?: Rarity;
}

export const BOARD_SKINS: BoardSkin[] = [
  { id: "classic", label: "Classic", light: "#cdd4f0", dark: "#7681c0", price: 0 },
  { id: "grass", label: "Grass", light: "#dbe8bd", dark: "#64a274", price: 200, rarity: "epic" },
  { id: "snow", label: "Snow", light: "#eaf1fb", dark: "#8babd4", price: 250, rarity: "epic" },
  { id: "gold", label: "Gold", light: "#f2d59a", dark: "#b87a3e", price: 420, rarity: "legendary" },
  { id: "diamond", label: "Diamond", light: "#d8f3f8", dark: "#66adc8", price: 480, rarity: "legendary" },
  { id: "lava", label: "Lava", light: "#f0b796", dark: "#a0525e", price: 460, rarity: "legendary" },
  { id: "void", label: "Void", light: "#beb2ea", dark: "#7867b8", price: 500, rarity: "legendary" },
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
