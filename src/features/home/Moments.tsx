"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import atlas from "@/art/atlas.json";
import { useProfileStore, selectLevel, puzzlesSolvedCount, academyStateFrom, daysPlayed } from "@/state/profileStore";
import { pieceViews, pieceTitle } from "@/content/pieceUnlocks";
import { rankForLevel } from "@/domain/progression/rank";
import { DAYS_OFF, GIFTS, lastDays } from "@/domain/progression/days";
import { todayKey } from "@/domain/progression/leveling";
import { useIdentity, getSeenPieces, markPiecesSeen, getSeenLevel, setSeenLevel, getSeenStreak, setSeenStreak, isCelebSeeded, markCelebSeeded, setPlayerPiece } from "@/lib/playerIdentity";
import { burst } from "@/lib/choices";
import { fx } from "@/lib/feedback";
import { Count, Hero, Icon } from "@/components/ui/art";
import { FORM, useHero } from "@/components/ui/bars";
import { Button, Sheet } from "@/components/ui/controls";

const SPARKS = ["#ffd25a", "#fff0a8", "#ff9279", "#8cf0ee"];
/** Sparks that fly once and are gone, or whatever the player has chosen to fly. */
export function Burst({ count = 24, of }: { count?: number; of?: string }) {
  const own = burst.useValue();
  const row = atlas.bursts.indexOf(of ?? own);
  return (
    <span className="burst" aria-hidden>
      {Array.from({ length: count }, (_, i) => <i key={i} className={row < 0 ? "" : "bit a-bursts"} style={{ "--x": (i % 3) * 9, "--y": row * 9, "--dx": Math.round(Math.cos(i * 2.4) * (70 + (i % 5) * 22)), "--dy": Math.round(Math.sin(i * 2.4) * (60 + (i % 4) * 20) - 40), backgroundColor: row < 0 ? SPARKS[i % SPARKS.length] : "", animationDelay: `${(i % 4) * 40}ms` } as CSSProperties} />)}
    </span>
  );
}

/** The last seven days, a burning flame for each one that something was played. */
export function Week() {
  const days = useProfileStore((s) => s.days);
  return (
    <ol className="grid grid-cols-7" aria-hidden>
      {lastDays(days).map((d, i) => (
        <li key={d.date} style={{ "--i": i } as CSSProperties} className={`grid justify-items-center gap-1 ${d.today ? "" : "text-soft"}`}><Icon name="flame" className={d.played ? "" : "unlit"} />{d.letter}</li>
      ))}
    </ol>
  );
}

function Moment({ label, sound, onClose, children }: { label: string; sound: () => void; onClose: () => void; children: ReactNode }) {
  useEffect(sound, [sound]);
  return <Sheet open onClose={onClose} label={label} className="moment"><div className="box p-4 text-center">{children}</div></Sheet>;
}

/**
 * What the player has just reached, one thing at a time: a new hero, a new level, a gift for days played, another day of a run.
 * What was reached before the first visit counts as seen.
 */
export default function Moments() {
  useIdentity();
  const state = useProfileStore();
  const { xp, streak, lastActiveDate, completed, bossCleared, solvedPuzzleIds, matches, claimedRewards, claimReward, hydrated } = state;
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

  const played = daysPlayed(state);
  const gifts = GIFTS.filter((g) => g.days <= played && !claimedRewards[`days-${g.days}`]);
  if (gifts.length) {
    const take = () => {
      fx.coin();
      setSeenStreak(lastActiveDate ?? ""); // one thing to celebrate a day is enough
      for (const g of gifts) void claimReward(`days-${g.days}`, 0, g.coins);
    };
    const coins = gifts.reduce((sum, g) => sum + g.coins, 0);
    return (
      <Moment label={`A gift for ${played} days`} sound={fx.chest} onClose={take}>
        <div className="relative mx-auto grid w-fit place-items-center pt-6 [--px:5px]"><Burst /><Icon name="chestOpen" size={24} className="arrive" /></div>
        <h2 className="mt-2 text-l">{played} days played</h2>
        <p className="mt-1 text-m text-gold"><Count icon="coin" size={16} what={`+${coins} coins`} className="justify-center gap-1">+{coins}</Count></p>
        <div className="mt-3"><Week /></div>
        <p className="mt-2 text-soft">Days played never go away.</p>
        <Button tone="gold" className="mt-4 w-[calc(100%-2*var(--px))]" onClick={take}>Take the coins</Button>
      </Moment>
    );
  }

  if (streak > 1 && lastActiveDate === todayKey() && getSeenStreak() !== lastActiveDate)
    return (
      <Moment label={`A run of ${streak} days`} sound={fx.streak} onClose={() => setSeenStreak(lastActiveDate)}>
        <div className="relative mx-auto w-fit [--px:5px]">
          <span className="kindle block"><Icon name="flame" size={24} /></span>
          <span className="embers" aria-hidden>{[-7, 5, -2, 8, -5, 3, -9, 6].map((dx, i) => <i key={dx} style={{ "--dx": dx, "--i": i } as CSSProperties} />)}</span>
        </div>
        <h2 className="mt-2 text-l">A run of {streak} days</h2>
        <div className="mt-3"><Week /></div>
        <p className="mt-2 text-soft">Up to {DAYS_OFF} days off in a row cost nothing.</p>
        <Button tone="gold" className="mt-4 w-[calc(100%-2*var(--px))]" onClick={() => setSeenStreak(lastActiveDate)}>Keep it burning</Button>
      </Moment>
    );
  return null;
}
