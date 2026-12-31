"use client";

import { useSyncExternalStore } from "react";

/** The hour of the game's world. "system" follows the player's clock; the stored words are older than that meaning. */
export type Theme = "light" | "dark" | "system";
export const THEME_KEY = "tabiya-theme";
/** "plain" swaps the pixel letters for the phone's own. */
export type ReadingFont = "pixel" | "plain";
export const FONT_KEY = "rang-font";

/** Dawn from 5, day from 8, dusk from 17, night from 20. Runs before the first paint, so it is written out as text. */
export const LOOK_INIT_SCRIPT = `(function(){var d=document.documentElement,t=null,f=null;try{t=localStorage.getItem('${THEME_KEY}');f=localStorage.getItem('${FONT_KEY}')}catch(e){}var h=new Date().getHours();d.dataset.time=t==='light'?'day':t==='dark'?'night':h<5||h>19?'night':h<8?'dawn':h<17?'day':'dusk';if(f==='plain')d.dataset.font=f;else delete d.dataset.font})()`;

/** Again after a change, and when the player returns hours later. */
export function applyLook(): void {
  if (typeof document !== "undefined") new Function(LOOK_INIT_SCRIPT)();
}

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };
function store(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  applyLook();
  listeners.forEach((l) => l());
}
const stored = (key: string) => (typeof localStorage === "undefined" ? null : localStorage.getItem(key));

export const setTheme = (t: Theme) => store(THEME_KEY, t);
export const setReadingFont = (f: ReadingFont) => store(FONT_KEY, f);
export const useTheme = (): Theme => useSyncExternalStore(subscribe, () => { const t = stored(THEME_KEY); return t === "light" || t === "dark" ? t : "system"; }, () => "system");
export const useReadingFont = (): ReadingFont => useSyncExternalStore(subscribe, () => (stored(FONT_KEY) === "plain" ? "plain" : "pixel"), () => "pixel");
