"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ALL_LESSONS } from "@/content/academy";
import { fx } from "@/lib/feedback";
import { getPlayerName, setPlayerName } from "@/lib/playerIdentity";
import { Face } from "@/components/ui/art";
import { Button, Sheet } from "@/components/ui/controls";
import Scene from "@/components/ui/Scene";

const KEY = "rang-onboarded";
const listeners = new Set<() => void>();

export function isOnboarded(): boolean {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(KEY) === "1";
}
export function setOnboarded(): void {
  try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
const useOnboarded = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, isOnboarded, () => true);

/** One screen: Pip says hello, asks for a name and leads straight into the first lesson. */
export default function Onboarding() {
  const onboarded = useOnboarded();
  const router = useRouter();
  const [name, setName] = useState(getPlayerName);
  if (onboarded) return null;

  function begin(then?: string) {
    setPlayerName(name.trim());
    setOnboarded();
    if (then) router.push(then);
  }
  return (
    <Sheet open onClose={() => begin()} label="Welcome" className="full">
      <form className="home !pb-[calc(20px+env(safe-area-inset-bottom))]" onSubmit={(e) => { e.preventDefault(); fx.chest(); begin(`/academy/${ALL_LESSONS[0].id}`); }}>
        <button type="button" className="icon-btn box hud ml-auto px-3" onClick={() => { fx.tap(); begin(); }}>Skip</button>
        <h1 className="home-title mt-3 text-xl [@media(max-height:640px)]:-mt-10 [@media(max-height:640px)]:text-left [@media(max-height:640px)]:text-l">Pawnquest</h1>
        <div className="home-low !mb-0">
          <Scene form="p" color="gold" pip="happy" />
          <div className="box box-paper p-3">
            <div className="flex items-start gap-3">
              <span className="box box-paper overflow-hidden bg-[#bfe3ff]"><Face sheet="cast" row={0} mood="happy" /></span>
              <p className="flex-1 min-[700px]:text-m min-[700px]:font-m">Hello, I&apos;m Pip. I&apos;m learning chess, too. We start at the very first square. What&apos;s your name?</p>
            </div>
            <input value={name} maxLength={14} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Hero name" autoComplete="off" enterKeyHint="go" className="box mt-3 block min-h-12 w-[calc(100%-2*var(--px))] bg-white px-3 text-m text-ink placeholder:text-[#7a6a72]" />
          </div>
          <Button type="submit" tone="gold" className="mt-3 w-[calc(100%-2*var(--px))]">Start my first lesson</Button>
        </div>
      </form>
    </Sheet>
  );
}
