"use client";

import { useSyncExternalStore } from "react";

/** The player's chosen avatar tint, persisted in localStorage (no DB migration). */
export type PlayerColorId =
  | "gold" | "red" | "blue" | "green" | "purple"
  | "diamond" | "void" | "lava" | "snow";

export interface PlayerColorDef {
  id: PlayerColorId;
  label: string;
  /** Shop price in coins (0 = free, available from the start). */
  price: number;
}

export const PLAYER_COLORS: PlayerColorDef[] = [
  { id: "gold", label: "Gold", price: 0 },
  { id: "red", label: "Crimson", price: 0 },
  { id: "blue", label: "Azure", price: 0 },
  { id: "green", label: "Jade", price: 0 },
  { id: "purple", label: "Amethyst", price: 0 },
  // Premium legendary materials — bought + equipped from the Shop.
  { id: "snow", label: "Snow", price: 180 },
  { id: "diamond", label: "Diamond", price: 300 },
  { id: "lava", label: "Lava", price: 320 },
  { id: "void", label: "Void", price: 360 },
];

const FREE_IDS = new Set(PLAYER_COLORS.filter((c) => c.price === 0).map((c) => c.id));

/** Shop item id for a colour (matches the owned-set key). */
export function colorItemId(id: PlayerColorId): string {
  return `color-${id}`;
}

/** A colour is usable if it's free or its shop item is owned. */
export function isColorOwned(id: PlayerColorId, owned: Record<string, true>): boolean {
  return FREE_IDS.has(id) || Boolean(owned[colorItemId(id)]);
}

const KEY = "rang-player-color";
const listeners = new Set<() => void>();

export function getPlayerColor(): PlayerColorId {
  if (typeof localStorage === "undefined") return "gold";
  const v = localStorage.getItem(KEY);
  return PLAYER_COLORS.some((c) => c.id === v) ? (v as PlayerColorId) : "gold";
}

export function setPlayerColor(id: PlayerColorId): void {
  try { localStorage.setItem(KEY, id); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Reactive accessor for the player's avatar tint. */
export function usePlayerColor(): PlayerColorId {
  return useSyncExternalStore(subscribe, getPlayerColor, () => "gold");
}
