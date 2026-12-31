"use client";

import { useEffect } from "react";
import { useMusicOn, playMusic, pauseMusic } from "@/lib/music";

/** Starts and stops the music with its switch, also right after the app was opened. */
export default function MusicPlayer() {
  const on = useMusicOn();
  useEffect(() => {
    if (on) void playMusic();
    else pauseMusic();
  }, [on]);
  return null;
}
