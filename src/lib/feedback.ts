"use client";

import { playSfx, prime, SFX_NOTES, type Sfx } from "@/lib/sound";
import { vibrate } from "@/lib/haptics";

/** One call per game moment: `fx.capture()` is its sound and its vibration, each with its own switch in Settings. */
export const fx = Object.fromEntries(
  (Object.keys(SFX_NOTES) as Sfx[]).map((name) => [name, () => {
    if (name === "tap") prime();
    playSfx(name);
    vibrate(name);
  }]),
) as Record<Sfx, () => void>;
