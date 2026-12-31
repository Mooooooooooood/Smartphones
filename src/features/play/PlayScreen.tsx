"use client";

import { useEffect } from "react";
import { useGameStore } from "@/state/gameStore";
import { Waiting } from "@/components/ui/Notice";
import { Match, Practice } from "./Match";
import Rivals from "./Rivals";

export default function PlayScreen() {
  const { mode, hydrated, hydrate } = useGameStore();
  useEffect(() => { void hydrate(); }, [hydrate]);
  if (!hydrated) return <Waiting />;
  return mode === "bot" ? <Match /> : mode === "practice" ? <Practice /> : <Rivals />;
}
