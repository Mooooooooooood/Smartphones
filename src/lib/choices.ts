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

const LESSON_KEY = "rang-lesson-at";
/** "lesson:step" of the lesson that is under way. */
export const lessonAt = choice(LESSON_KEY, "");

const FRIEND_KEY = "rang-friend";
/** Who keeps the hero company at the lake, out of a capsule. "": nobody. */
export const friend = choice(FRIEND_KEY, "");

const SKY_KEY = "rang-sky";
/** What flies over the lake. "": only clouds. */
export const sky = choice(SKY_KEY, "");

const BURST_KEY = "rang-burst";
/** What flies when there is something to celebrate. "": sparks. */
export const burst = choice(BURST_KEY, "");

const COACH_KEY = "rang-coach";
/** "off": no warnings in a match. */
export const coach = choice(COACH_KEY, "on");
