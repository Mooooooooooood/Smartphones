"use client";

import { useEffect, useState } from "react";
import atlas from "@/art/atlas.json";
import { achievementViews } from "@/content/achievements";
import { academyProgress, nextRecommended } from "@/domain/academy/progression";
import { rankForLevel } from "@/domain/progression/rank";
import { PRIZES } from "@/content/capsules";
import { nameOf } from "@/content/guides";
import { pieceViews } from "@/content/pieceUnlocks";
import { titleLabel } from "@/content/titles";
import { worldOf } from "@/content/academy/worlds";
import type { MatchRow } from "@/data/db";
import { loadFirstTries } from "@/data/puzzleRepository";
import { tokensLeft } from "@/domain/progression/capsules";
import { DAYS_OFF, GIFTS } from "@/domain/progression/days";
import { academyStateFrom, bestRun, daysPlayed, puzzlesSolvedCount, runOf, selectLevel, useProfileStore } from "@/state/profileStore";
import { setPlayerName, setPlayerPiece, usePlayerName, usePlayerPiece, type BuddyPiece } from "@/lib/playerIdentity";
import { usePlayerTitle } from "@/lib/playerTitle";
import { fx } from "@/lib/feedback";
import { Face, Hero, Icon, scenery, Sign, Tile } from "@/components/ui/art";
import { FORM, TopBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton, Meter, Row } from "@/components/ui/controls";
import { Waiting } from "@/components/ui/Notice";
import { Week } from "@/features/home/Moments";

/** Each can be looked through again. */
function Matches({ of }: { of: MatchRow[] }) {
  return (
    <ul className="mt-1 grid">
      {of.map((m, i) => {
        const change = m.ratingAfter - m.ratingBefore;
        const moves = Math.ceil((m.sans?.length ?? m.moves) / 2);
        const again = Boolean(m.id && (m.sans?.length || m.pgn));
        return (
          <li key={m.id ?? i}>
            <Row
              href={again ? `/play/review?id=${m.id}` : undefined}
              picture={<Face sheet="cast" row={Math.max(0, atlas.cast.indexOf(m.opponentId))} mood={m.result === "win" ? "sad" : m.result === "loss" ? "happy" : "idle"} />}
              title={nameOf(m.opponentId)}
              right={<span className="flex items-center gap-1"><span className={change > 0 ? "text-good" : "text-soft"}>{change > 0 ? "+" : ""}{change}</span>{again ? <Sign name="next" className="text-soft" /> : null}</span>}
            >
              {{ win: "You won", loss: "You lost", draw: "A draw" }[m.result]} in {moves} {moves === 1 ? "move" : "moves"}
            </Row>
          </li>
        );
      })}
    </ul>
  );
}

export default function ProfileScreen() {
  const state = useProfileStore();
  const { xp, completed, bossCleared, puzzleRating, playRating, solvedPuzzleIds, matches, claimedRewards, claimReward, hydrated } = state;
  const [run, best, played, tokens] = [runOf(state), bestRun(state), daysPlayed(state), tokensLeft(state)];
  const { form, color } = useHero();
  const name = usePlayerName();
  const title = usePlayerTitle();
  const worn = usePlayerPiece();
  const [heroSeen, lookAtHero] = useState<BuddyPiece | null>(null);
  const [older, showOlder] = useState(false);
  const [badgeSeen, lookAtBadge] = useState<{ id: string; coins?: number } | null>(null);
  const [first, setFirst] = useState({ tried: 0, right: 0 });
  useEffect(() => { if (hydrated) void loadFirstTries().then(setFirst); }, [hydrated, solvedPuzzleIds]);

  const level = selectLevel(xp);
  const academy = academyStateFrom(completed, bossCleared);
  const lessons = academyProgress(academy);
  const wins = matches.filter((m) => m.result === "win").length;
  const solved = puzzlesSolvedCount(solvedPuzzleIds);
  const heroes = pieceViews({ solved, wins, academy });
  const hero = heroes.find((h) => h.piece === (heroSeen ?? worn))!;
  const badges = achievementViews({ wins, solved, bestRun: best, accGames: first.tried, accPct: first.tried ? first.right / first.tried : 0, academy });
  const badge = badges.find((b) => b.id === badgeSeen?.id);
  if (!hydrated) return <Waiting />;

  const waits = (b: (typeof badges)[number]) => b.unlocked && !claimedRewards[`ach-${b.id}`];
  const step = nextRecommended(academy);
  const nextGift = GIFTS.find((g) => g.days > played);
  const art = worldOf(step.lesson?.tier ?? step.boss?.tier ?? 3).art;

  function tapBadge(b: (typeof badges)[number]) {
    lookAtBadge({ id: b.id, coins: waits(b) ? b.coins : undefined });
    if (!waits(b)) return;
    fx.chest();
    void claimReward(`ach-${b.id}`, 0, b.coins);
  }

  return (
    <div className="page page-wide">
      <TopBar />
      <div>
        <h1 className="sr-only">Profile</h1>
        <div {...scenery(`world-${art}`, "mt-3 grid h-56 items-end justify-center overflow-clip pb-3 [--px:3px]")}>
          <Hero form={form} color={color} />
        </div>
        <section className="box p-3">
          <label className="flex items-center gap-2 text-l">
            <input value={name} maxLength={14} placeholder="Player" aria-label="Player name" autoComplete="off" className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-soft" onChange={(e) => setPlayerName(e.target.value)} />
            <Sign name="pencil" className="text-soft" />
          </label>
          <p className="text-gold">{title === "none" ? rankForLevel(level.level).title : titleLabel(title)}</p>
          <Meter value={level.progress} className="mt-2" />
          <p className="mt-2 text-soft">{level.span - level.intoLevel} XP to level {level.level + 1}</p>
          <LinkButton tone="gold" href={step.href} className="mt-3 w-[calc(100%-2*var(--px))]">{step.cta}</LinkButton>
        </section>
        <ul className="grid grid-cols-2 text-center">
          <Tile icon="trophy" value={`${wins}`} what={wins === 1 ? "win" : "wins"} />
          <Tile icon="book" value={`${lessons.done}/${lessons.total}`} what="lessons" />
          <Tile icon="puzzle" value={`${puzzleRating}`} what="puzzle strength" />
          <Tile icon="swords" value={`${playRating}`} what="match strength" />
        </ul>
        <Row href="/capsules" picture={<Icon name="capsule" size={24} />} title="Capsule machine">{PRIZES.filter((p) => state.owned[p.id]).length} of {PRIZES.length} found{tokens ? `, ${tokens} ${tokens === 1 ? "token" : "tokens"} to use` : ""}</Row>
        <section className="box p-3">
          <h2 className="mb-2 text-m">{run > 1 ? `A run of ${run} days` : "Your week"}</h2>
          <Week />
          <p className="mt-2 text-soft">A lesson, a puzzle or a match lights the flame. Up to {DAYS_OFF} days off in a row cost nothing.</p>
        </section>
        <section className="box p-3">
          <h2 className="text-m">{played} {played === 1 ? "day" : "days"} played</h2>
          <ol className="mt-2 grid grid-cols-8 big:grid-cols-4" aria-hidden>
            {GIFTS.map((g) => (
              <li key={g.days} className={`grid justify-items-center gap-1 ${g.days <= played ? "" : "text-soft"}`}><Icon name={g.days <= played ? "chestOpen" : "chest"} className={g.days <= played ? "" : "unlit"} />{g.days}</li>
            ))}
          </ol>
          <p className="mt-2 text-soft">{nextGift ? `The next gift waits at ${nextGift.days} days: ${nextGift.coins} coins. ` : "You have opened every gift. "}{best > 1 ? `Your longest run was ${best} days. ` : ""}Days played never go away.</p>
        </section>
      </div>
      <div>
        <h2 className="mt-5 text-m wide:mt-3">Your hero</h2>
        <div role="radiogroup" aria-label="Your hero" className="mt-1 grid grid-cols-3 gap-1">
          {heroes.map((h) => (
            <Button key={h.piece} small role="radio" aria-checked={h.piece === worn} aria-label={`${h.title}${h.unlocked ? "" : ", locked"}`} className="h-22 !min-w-0 !items-start overflow-hidden !p-0 min-[700px]:h-32" onClick={() => { lookAtHero(h.piece); if (h.unlocked) setPlayerPiece(h.piece); }}>
              <Hero form={FORM[h.piece]} color={color} mood={h.piece === worn ? "happy" : "idle"} className={h.unlocked ? "" : "unlit"} />
              {h.unlocked ? null : <Sign name="lock" className="absolute right-1 bottom-1 text-soft" />}
            </Button>
          ))}
        </div>
        <p role="status" className="mt-1 min-h-11 text-soft"><span className="text-cream">The {hero.title}. </span>{hero.unlocked ? hero.tagline : `${hero.hint}${hero.target > 1 ? ` ${hero.current} of ${hero.target}.` : ""}`}</p>

        <h2 id="badges" className="mt-4 flex items-baseline justify-between text-m">Badges<span className="text-s font-s text-soft">{badges.filter((b) => b.unlocked).length} of {badges.length}</span></h2>
        <ul className="mt-1 grid grid-cols-4 gap-1 big:grid-cols-2" aria-labelledby="badges">
          {badges.map((b) => (
            <li key={b.id} className="grid">
              <button type="button" aria-pressed={b.id === badge?.id} className={`box grid min-h-20 justify-items-center content-center gap-1 py-2 ${waits(b) ? "box-gold box-raised" : ""} ${b.id === badge?.id ? "[--edge:#fff]" : ""}`} onClick={() => { fx.tap(); tapBadge(b); }}>
                <Icon name={b.icon} size={24} className={waits(b) ? "eager" : b.unlocked ? "" : "unlit"} />
                <span className="sr-only">{b.name}, {waits(b) ? "take" : b.unlocked ? "earned" : "not yet earned"}</span>
                <span className="flex min-h-6 items-center gap-1">{waits(b) ? <><Icon name="coin" size={12} />{b.coins}<span className="sr-only"> coins</span></> : b.unlocked ? <Sign name="check" className="text-good" /> : <span className="text-soft">{b.target > 1 ? `${b.current}/${b.target}` : ""}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="mt-1 min-h-11 text-soft">{badge ? <><span className="text-cream">{badge.name}. </span>{badge.description}{badge.unlocked ? ` Done${badgeSeen?.coins ? `: ${badge.coins} coins for you` : ""}.` : ""}</> : badges.some(waits) ? "A badge has coins for you. Tap it." : "Tap a badge to see what it takes."}</p>

        <h2 className="mt-4 text-m">Your matches</h2>
        {matches.length ? <Matches of={matches.slice(0, 5)} /> : <p className="mt-1 text-soft">Your matches will stand here, ready to look through again.</p>}
        {matches.length > 5 ? (
          <details className="group" onToggle={(e) => showOlder(e.currentTarget.open)}>
            <summary className="box flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 p-3 [&::-webkit-details-marker]:hidden">Older matches<Sign name="next" className="text-soft group-open:rotate-90" /></summary>
            {older ? <Matches of={matches.slice(5)} /> : null}
          </details>
        ) : null}
        <div className="mt-4"><Row href="/about" picture={<Icon name="scroll" size={24} />} title="About Pawnquest">What it keeps, and who made what</Row></div>
      </div>
    </div>
  );
}
