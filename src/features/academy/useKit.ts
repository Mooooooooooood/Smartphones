"use client";

import { useEffect, useState } from "react";
import { loadPuzzles } from "@/content/puzzles";
import { NEEDS, type Kit } from "@/domain/academy/drills";
import { knows, learn, type Helper } from "@/domain/academy/endgames";
import { createEngine } from "@/domain/chess/engineClient";
import { useProfileStore } from "@/state/profileStore";

/**
 * What the tasks of these lessons are made of: the puzzles, and for some endings a table of every position, worked out
 * on the engine's own thread. Null until it is all there.
 */
export function useKit(lessons: string[]): Kit | null {
  const [kit, setKit] = useState<Kit | null>(null);
  const kinds = [...new Set(lessons.flatMap((id) => NEEDS[id] ?? []))].sort().join("");
  useEffect(() => {
    let gone = false;
    const engine = createEngine();
    const tables = ([...kinds] as Helper[]).filter((kind) => !knows(kind)).map((kind) => engine.run("endgame", kind).then((table) => learn(kind, table)));
    void Promise.all([loadPuzzles(), ...tables]).then(([book]) => {
      if (!gone) setKit({ random: Math.random, book, rating: useProfileStore.getState().puzzleRating });
    });
    return () => { gone = true; engine.close(); };
  }, [kinds]);
  return kit;
}
