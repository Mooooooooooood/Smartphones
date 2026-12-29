"use client";

import { useEffect } from "react";
import { primeOnFirstGesture } from "@/lib/sound";
import { applyBoardSkin, getBoardSkinId } from "@/lib/boardSkin";
import { useProfileStore } from "@/state/profileStore";

/** What every screen needs at start-up: stored progress, sound, board skin, and the offline service worker. */
export default function PwaRegister() {
  useEffect(() => {
    void useProfileStore.getState().hydrate();
    primeOnFirstGesture();
    applyBoardSkin(getBoardSkinId());
    if (matchMedia("(display-mode: standalone)").matches) void navigator.storage?.persist?.(); // installed: ask to be spared when space runs out
    // The native app brings its files along, and the development server's change by the minute.
    const native = (window as { Capacitor?: { isNativePlatform(): boolean } }).Capacitor?.isNativePlatform();
    if (native || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
