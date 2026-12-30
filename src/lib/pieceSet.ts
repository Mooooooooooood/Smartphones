"use client";

import { useSyncExternalStore } from "react";

/** The chess set the player moves, kept on the device like the board skin. */
export const PIECE_SETS = [
  { id: "classic", label: "Ivory & Ebony", price: 0 },
  { id: "frost", label: "Frost", price: 150 },
  { id: "grove", label: "Grove", price: 150 },
  { id: "ember", label: "Ember", price: 220 },
  { id: "candy", label: "Candy", price: 220 },
  { id: "royal", label: "Royal", price: 320 },
  { id: "crystal", label: "Crystal", price: 380 },
];

const KEY = "rang-piece-set";
const listeners = new Set<() => void>();

export function getPieceSet(): string {
  if (typeof localStorage === "undefined") return "classic";
  const v = localStorage.getItem(KEY);
  return PIECE_SETS.some((s) => s.id === v) ? (v as string) : "classic";
}
export function setPieceSet(id: string): void {
  try { localStorage.setItem(KEY, id); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}
export function usePieceSet(): string {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, getPieceSet, () => "classic");
}
