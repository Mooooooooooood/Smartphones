"use client";

import { useEffect } from "react";
import { useGameStore } from "@/state/gameStore";
import { Match, Practice } from "./Match";
import Rivals from "./Rivals";

export default function PlayScreen() {
  const { mode, hydrate } = useGameStore();
  useEffect(() => { void hydrate(); }, [hydrate]);
  return mode === "bot" ? <Match /> : mode === "practice" ? <Practice /> : <Rivals />;
}
