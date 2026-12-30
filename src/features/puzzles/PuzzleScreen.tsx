"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PUZZLE_THEMES } from "@/content/puzzles";
import PuzzleHub from "./PuzzleHub";
import PuzzleSet from "./PuzzleSet";

/** /puzzles alone is the place to choose; ?climb=1, ?daily=1, ?review=1 and ?theme=… are the sets. */
export default function PuzzleScreen() {
  const params = useSearchParams();
  const [round, setRound] = useState(0);
  const theme = PUZZLE_THEMES.find((t) => t === params.get("theme"));
  const mode = theme ? "practice" : (["climb", "daily", "review"] as const).find((m) => params.get(m) === "1");
  return mode ? <PuzzleSet key={`${mode} ${theme} ${round}`} mode={mode} theme={theme} again={() => setRound(round + 1)} /> : <PuzzleHub />;
}
