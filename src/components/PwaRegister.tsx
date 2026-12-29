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
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
