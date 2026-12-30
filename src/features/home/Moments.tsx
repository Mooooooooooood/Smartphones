"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useProfileStore, selectLevel, puzzlesSolvedCount, academyStateFrom } from "@/state/profileStore";
import { pieceViews, pieceTitle } from "@/content/pieceUnlocks";
import { rankForLevel } from "@/domain/progression/rank";
import { streakCalendar } from "@/domain/progression/streak";
import { todayKey } from "@/domain/progression/leveling";
import { useIdentity, getSeenPieces, markPiecesSeen, getSeenLevel, setSeenLevel, getSeenStreak, setSeenStreak, isCelebSeeded, markCelebSeeded, setPlayerPiece } from "@/lib/playerIdentity";
import { fx } from "@/lib/feedback";
import { Hero, Icon, Sign } from "@/components/ui/art";
import { FORM, useHero } from "@/components/ui/bars";
import { Button, Sheet } from "@/components/ui/controls";

/** Sparks that fly once and are gone. */
export function Burst({ colours = ["#ffd25a", "#fff0a8", "#ff9279", "#8cf0ee"], count = 24 }: { colours?: string[]; count?: number }) {
  return (
    <span className="burst" aria-hidden>
      {Array.from({ length: count }, (_, i) => <i key={i} style={{ "--dx": Math.round(Math.cos(i * 2.4) * (70 + (i % 5) * 22)), "--dy": Math.round(Math.sin(i * 2.4) * (60 + (i % 4) * 20) - 40), background: colours[i % colours.length], animationDelay: `${(i % 4) * 40}ms` } as CSSProperties} />)}
    </span>
  );
}

/** The last seven days, a flame for each one that counted. */
export function Week({ streak, lastActiveDate }: { streak: number; lastActiveDate: string | null }) {
  return (
    <ol className="grid grid-cols-7" aria-hidden>
      {streakCalendar(lastActiveDate, streak, undefined, 7).map((d, i) => (
        <li key={d.date} style={{ "--i": i } as CSSProperties} className={`grid justify-items-center gap-1 ${d.isToday ? "" : "text-soft"}`}>{d.active ? <Icon name="flame" /> : <Sign name="minus" className="my-1" />}{d.dow}</li>
      ))}
    </ol>
  );
}

function Moment({ label, sound, onClose, children }: { label: string; sound: () => void; onClose: () => void; children: ReactNode }) {
  useEffect(sound, [sound]);
  return <Sheet open onClose={onClose} label={label} className="moment"><div className="box p-4 text-center">{children}</div></Sheet>;
}

/**
 * What the player has just reached, one thing at a time: a new hero, a new level, another day in a row.
 * What was reached before the first visit counts as seen.
 */
export default function Moments() {
  useIdentity();
  const { xp, streak, lastActiveDate, completed, bossCleared, solvedPuzzleIds, matches, hydrated } = useProfileStore();
  const { form, color } = useHero();
  const unlocked = pieceViews({ solved: puzzlesSolvedCount(solvedPuzzleIds), wins: matches.filter((m) => m.result === "win").length, academy: academyStateFrom(completed, bossCleared) }).filter((p) => p.unlocked).map((p) => p.piece);
  const { level } = selectLevel(xp);
  useEffect(() => {
    if (!hydrated || isCelebSeeded()) return;
    markPiecesSeen(unlocked);
    setSeenLevel(level);
    setSeenStreak(lastActiveDate ?? "");
    markCelebSeeded();
  }, [hydrated, unlocked, level, lastActiveDate]);
  if (!hydrated || !isCelebSeeded()) return null;

  const piece = unlocked.find((p) => !getSeenPieces()[p]);
  if (piece)
    return (
      <Moment key={piece} label="A new hero" sound={fx.chest} onClose={() => markPiecesSeen([piece])}>
        <h2 className="text-l">A new hero</h2>
        <div className="relative mx-auto mt-2 grid w-fit place-items-center [--px:4px]"><Burst /><Hero form={FORM[piece]} color={color} mood="happy" className="arrive" /></div>
        <p className="mt-2 text-m text-gold">The {pieceTitle(piece)}</p>
        <div className="mt-4 grid gap-2">
          <Button tone="gold" onClick={() => { setPlayerPiece(piece); markPiecesSeen([piece]); }}>Play as this hero</Button>
          <Button onClick={() => markPiecesSeen([piece])}>Stay as I am</Button>
        </div>
      </Moment>
    );

  if (level > getSeenLevel()) {
    const rank = rankForLevel(level);
    return (
      <Moment label={`Level ${level}`} sound={fx.level} onClose={() => setSeenLevel(level)}>
        <div className="relative mx-auto grid w-fit place-items-center pt-6 [--px:4px]"><i className="rays" /><Burst /><Hero form={form} color={color} mood="happy" className="arrive" /></div>
        <h2 className="rise-in mt-2 text-xl text-gold">Level {level}</h2>
        <p className="mt-1">{rank.minLevel === level ? `You are now a ${rank.title}.` : rank.next ? `${rank.next.title} at level ${rank.next.atLevel}.` : rank.title}</p>
        <Button tone="gold" className="mt-4 w-[calc(100%-2*var(--px))]" onClick={() => setSeenLevel(level)}>Onward</Button>
      </Moment>
    );
  }

  if (streak > 1 && lastActiveDate === todayKey() && getSeenStreak() !== lastActiveDate)
    return (
      <Moment label={`${streak} days in a row`} sound={fx.streak} onClose={() => setSeenStreak(lastActiveDate)}>
        <div className="relative mx-auto w-fit [--px:5px]">
          <span className="kindle block"><Icon name="flame" size={24} /></span>
          <span className="embers" aria-hidden>{[-7, 5, -2, 8, -5, 3, -9, 6].map((dx, i) => <i key={dx} style={{ "--dx": dx, "--i": i } as CSSProperties} />)}</span>
        </div>
        <h2 className="mt-2 text-l">{streak} days in a row</h2>
        <div className="mt-3"><Week streak={streak} lastActiveDate={lastActiveDate} /></div>
        <Button tone="gold" className="mt-4 w-[calc(100%-2*var(--px))]" onClick={() => setSeenStreak(lastActiveDate)}>Keep it burning</Button>
      </Moment>
    );
  return null;
}
