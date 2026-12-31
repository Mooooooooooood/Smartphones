"use client";

import { useEffect } from "react";
import { primeOnGesture } from "@/lib/sound";
import { isNative } from "@/lib/native";
import { bringBack } from "@/data/backup";
import { useProfileStore } from "@/state/profileStore";

/** What every screen needs at start-up: stored progress, sound, and the offline service worker. */
export default function PwaRegister() {
  useEffect(() => {
    // Again whenever the player comes back to this tab, because another one may have earned something.
    const readProgress = () => { if (!document.hidden) void useProfileStore.getState().hydrate(); };
    readProgress();
    void bringBack().then((back) => { if (back) location.reload(); }).catch(() => {});
    document.addEventListener("visibilitychange", readProgress);
    primeOnGesture();
    // Safari doesn't focus a button that is tapped, and a window it opens couldn't give the focus back.
    document.addEventListener("click", (e) => (e.target as Element).closest<HTMLElement>("button, a")?.focus({ preventScroll: true }), true);
    // The white frame is for keys. Safari draws it around everything that a script gives the focus to, after a tap as well.
    const tapped = (yes: boolean) => () => document.documentElement.toggleAttribute("data-tapped", yes);
    tapped(matchMedia("(pointer: coarse)").matches)(); // a phone, until a key is pressed
    document.addEventListener("pointerdown", tapped(true), true);
    document.addEventListener("keydown", tapped(false), true);
    if (matchMedia("(display-mode: standalone)").matches) void navigator.storage?.persist?.(); // installed: ask to be spared when space runs out
    // The native app brings its files along, and the development server's change by the minute.
    if (isNative() || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
