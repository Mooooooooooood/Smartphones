"use client";

import { useSearchParams } from "next/navigation";
import { PUZZLE_THEMES, type PuzzleTheme } from "@/content/puzzles/beginner";
import type { PuzzleMode } from "@/state/puzzleStore";
import PuzzleHub from "./PuzzleHub";
import PuzzleSet from "./PuzzleSet";

/** /puzzles alone is the place to choose; ?climb=1, ?daily=1, ?review=1 and ?theme=… are the sets. */
export default function PuzzleScreen() {
  const params = useSearchParams();
  const theme = PUZZLE_THEMES.find((t) => t === params.get("theme")) as PuzzleTheme | undefined;
  const mode: PuzzleMode | undefined = theme ? "practice" : (["climb", "daily", "review"] as const).find((m) => params.get(m) === "1");
  return mode ? <PuzzleSet key={mode + theme} mode={mode} theme={theme} /> : <PuzzleHub />;
}
