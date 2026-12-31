"use client";

import { useState } from "react";
import atlas from "@/art/atlas.json";
import { nameOf } from "@/content/guides";
import { OPPONENTS, opponentById } from "@/content/opponents";
import type { SideChoice } from "@/domain/chess/side";
import { MATCH_COINS, useProfileStore } from "@/state/profileStore";
import { useGameStore } from "@/state/gameStore";
import { coach } from "@/lib/choices";
import { usePieceSet } from "@/lib/pieceSet";
import { fx } from "@/lib/feedback";
import { Character, Count, Face, PieceSprite, scenery, Sign } from "@/components/ui/art";
import { TopBar } from "@/components/ui/bars";
import { Button, Segments } from "@/components/ui/controls";

/** Choose a rival and a colour, then play. The next one still to be beaten stands ready. */
export default function Rivals() {
  const { matches } = useProfileStore();
  const { startMatch, startPractice } = useGameStore();
  const set = usePieceSet();
  const warned = coach.useValue() !== "off";
  const beaten = new Set(matches.filter((m) => m.result === "win").map((m) => m.opponentId));
  const [picked, setPicked] = useState<string | null>(null);
  const [side, setSide] = useState<SideChoice>("w");
  const rival = opponentById(picked) ?? OPPONENTS.find((o) => !beaten.has(o.id)) ?? OPPONENTS[OPPONENTS.length - 1];
  const man = (s: "w" | "b") => <span className="-mt-2.5 [--px:1px]"><PieceSprite kind="p" side={s} set={set} /></span>;
  return (
    <div className="page page-fill page-wide">
      <TopBar />
      <h1 className="sr-only">Play a match</h1>
      <section key={rival.id} aria-live="polite" {...scenery(rival.home, "mt-3 flex items-end gap-4 px-2 pt-8 wide:pr-[calc(50%+16px)]")}>
        <Character who={rival.id} mood="idle" />
        <p className="box box-paper bubble bubble-long mb-6 flex-1">{rival.says.hello}</p>
      </section>
      <div className="wide:py-6 wide:pr-3">
        <section className="box p-3">
          <div className="flex items-center gap-x-3 big:flex-wrap">
            <div className="min-w-0 flex-1 big:basis-full">
              <h2 className="text-m">{rival.name}</h2>
              <p className="text-soft">{rival.level}, strength {rival.rating}</p>
            </div>
            <p className="grid justify-items-end big:justify-items-start"><span>+{rival.xpReward} XP</span><Count icon="coin" what={`+${MATCH_COINS.win} coins`}>+{MATCH_COINS.win}</Count></p>
          </div>
          <p className="mt-1">{!rival.coach ? "No warnings here, and no way back." : warned ? "Bea warns you, and moves can be taken back." : "Moves can be taken back here."}</p>
        </section>
        <div role="radiogroup" aria-label="Your rival" className="rivals mt-1 grid grid-cols-6 gap-1">
          {OPPONENTS.map((o) => (
            <Button key={o.id} small role="radio" aria-checked={o.id === rival.id} aria-label={`${o.name}, strength ${o.rating}${beaten.has(o.id) ? ", beaten" : ""}`} className="!min-w-0 flex-col !gap-0 !px-0" onClick={() => setPicked(o.id)}>
              <span className="max-[359px]:[--px:1.5px]"><Face sheet="cast" row={atlas.cast.indexOf(o.id)} /></span>
              <span className="name">{nameOf(o.id)}</span>
              {beaten.has(o.id) ? <Sign name="check" className="absolute right-0 top-0 text-good drop-shadow-[0_2px_0_#0a0720]" /> : null}
            </Button>
          ))}
        </div>
        <div className="mt-2">
          <Segments label="Your colour" value={side} onChange={setSide} options={[{ value: "w", label: <>{man("w")}White</> }, { value: "b", label: <>{man("b")}Black</> }, { value: "random", label: "Either" }]} />
        </div>
        <Button tone="gold" className="mt-2 w-[calc(100%-2*var(--px))] !min-h-16" onClick={() => { fx.move(); startMatch(rival.id, side); }}>Play {nameOf(rival.id)}</Button>
        <Button small className="mt-2 w-[calc(100%-2*var(--px))]" onClick={() => void startPractice()}>Practice board: move both sides yourself</Button>
      </div>
    </div>
  );
}
