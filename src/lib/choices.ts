"use client";

import { useSyncExternalStore } from "react";

/** One choice kept on the device. `first` counts until the player picks something. */
function choice(key: string, first: string) {
  const listeners = new Set<() => void>();
  const get = () => (typeof localStorage === "undefined" ? null : localStorage.getItem(key)) ?? first;
  return {
    get,
    set(value: string) {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* storage unavailable */
      }
      listeners.forEach((l) => l());
    },
    useValue: () =>
      useSyncExternalStore(
        (l) => {
          listeners.add(l);
          return () => listeners.delete(l);
        },
        get,
        () => first,
      ),
  };
}

const COACH_KEY = "rang-coach";
/** "off": no warnings in a match. */
export const coach = choice(COACH_KEY, "on");
