"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useProfileStore, academyStateFrom, runOf } from "@/state/profileStore";
import { todayKey } from "@/domain/progression/leveling";
import { nextRecommended } from "@/domain/academy/progression";
import { tokensEarned, tokensLeft } from "@/domain/progression/capsules";
import { dailyForToday, dailyBonusClaimable, dailyDoneCount, DAILY_BONUS_COINS, DAILY_BONUS_XP, DAILY_TASK_COINS } from "@/domain/training/daily";
import { useDailyPuzzleDone } from "@/domain/training/dailyPuzzle";
import { training } from "@/domain/training/practice";
import { dueSkills } from "@/domain/training/srs";
import { fx } from "@/lib/feedback";
import { Icon, Sign, Sprite } from "@/components/ui/art";
import { TopBar, useHero } from "@/components/ui/bars";
import { LinkButton } from "@/components/ui/controls";
import Scene from "@/components/ui/Scene";
import Moments from "./Moments";

const LEFT = ["", "One quest left today.", "Two quests left today.", "Three small quests today."];

export default function Home() {
  const { xp, completed, bossCleared, cards, attemptedPuzzleIds, daily: stored, claimDailyBonus } = useProfileStore();
  const run = useProfileStore(runOf);
  const machine = useProfileStore(tokensEarned) > 0; // it comes to the shore with the first lesson
  const tokens = useProfileStore(tokensLeft);
  // The very first puzzles are the easiest ones, not the one of the day.
  const puzzleOfTheDay = !useDailyPuzzleDone() && Object.keys(attemptedPuzzleIds).length > 0;
  const { form, color } = useHero();
  const [opened, setOpened] = useState(false);
  useEffect(() => { void useProfileStore.getState().hydrate(); }, []);

  // What was learned is kept in shape before something new comes on top.
  const due = training(dueSkills(cards)).length;
  const step = due ? { kind: "training", href: "/training", cta: `${due} short tasks from your lessons` } : nextRecommended(academyStateFrom(completed, bossCleared));
  const today = dailyForToday(stored, todayKey());
  const done = dailyDoneCount(today);
  const ready = dailyBonusClaimable(today);
  const quests = [
    { name: "Learn", what: due ? "today's training" : "finish a lesson", icon: "book", href: step.kind === "done" ? "/academy" : step.href, done: today.academyTaskDone, coins: DAILY_TASK_COINS.academy },
    { name: "Solve", what: "solve a puzzle", icon: "puzzle", href: puzzleOfTheDay ? "/puzzles?daily=1" : "/puzzles?climb=1", done: today.puzzleTaskDone, coins: DAILY_TASK_COINS.puzzle },
    { name: "Play", what: "play a match", icon: "swords", href: "/play", done: today.playTaskDone, coins: DAILY_TASK_COINS.play },
  ];
  const line = opened ? `${DAILY_BONUS_XP} XP and ${DAILY_BONUS_COINS} coins for you.`
    : xp === 0 ? "Learn chess, one small quest at a time."
    : ready ? "All three done. Your chest is ready."
    : today.bonusClaimed ? "All done for today. Well played."
    : `${run > 1 ? `A run of ${run} days. ` : ""}${LEFT[3 - done]}`;

  // On a low screen these make room: the flame and the box below say the same as the usual line, and the greeting is not news.
  const spare = opened || ready ? "" : xp > 0 ? "usual" : "greeting";

  return (
    <div className="home">
      <Moments />
      <div className="box hud px-2"><TopBar /></div>
      <h1 className="home-title mt-3 text-xl [@media(max-height:640px)]:mt-1 [@media(max-height:640px)]:text-l">Pawnquest</h1>
      <p role="status" className={`box hud mx-auto mt-2 px-3 py-1 text-center ${spare}`}>{line}</p>

      <div className="home-low">
        <Scene form={form} color={color} mood={ready || opened ? "happy" : "idle"} pip={ready ? "shock" : opened ? "happy" : "idle"} />
        {machine ? (
          <div className="home-view">
            <Link href="/capsules" aria-label={`Capsule machine, ${tokens === 1 ? "1 token" : `${tokens} tokens`}`} className="grid -translate-y-full justify-items-center" style={{ "--x": 238, "--y": 269 } as CSSProperties} onClick={fx.tap}>
              {tokens ? <span className="box box-raised flex items-center gap-1 px-1.5"><Icon name="token" size={12} />{tokens}</span> : null}
              <span role="img" aria-label="Capsule machine"><Sprite sheet="shore" w={38} h={62} /></span>
            </Link>
          </div>
        ) : null}
        <section className="box hud p-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
            <h2 className="text-m">Today</h2>
            <p className="text-soft">{done}/3 quests done</p>
          </div>
          <ul className="evenly mt-1">
            {quests.map((q) => (
              <li key={q.name}>
                <Link href={q.href} className="relative grid justify-items-center py-1" onClick={fx.tap}>
                  <Icon name={q.icon} />
                  {q.name}<span className="sr-only">: {q.what},</span>
                  {q.done ? <span className="flex items-center gap-1 text-good"><Sign name="check" className="!size-4 big:hidden" />Done</span> : <span className="flex items-center gap-1 text-soft"><Icon name="coin" size={12} className="[--px:1.5px]" />{q.coins}<span className="sr-only"> coins</span></span>}
                </Link>
              </li>
            ))}
            <li className="grid">
              <button
                type="button"
                aria-disabled={!ready}
                className={`relative grid content-start justify-items-center py-1 ${ready ? "box box-raised box-gold" : ""}`}
                onClick={() => { if (!ready) return; fx.chest(); setOpened(true); void claimDailyBonus(); }}
              >
                <Icon name={today.bonusClaimed ? "chestOpen" : "chest"} size={24} className={ready ? "eager" : ""} />
                <span className="sr-only">Daily chest for all three quests:</span>
                <span className={`mt-1 flex items-center gap-1 ${ready ? "" : "text-soft"}`}>{today.bonusClaimed ? "Opened" : ready ? "Open" : <><Icon name="coin" size={12} className="[--px:1.5px]" />{DAILY_BONUS_COINS}<span className="sr-only"> coins and {DAILY_BONUS_XP} XP</span></>}</span>
              </button>
            </li>
          </ul>
        </section>
        <LinkButton tone="gold" href={step.href} className="mt-3 !min-h-16 flex-col !gap-0">
          {step.kind === "training" ? "Today's training" : step.kind === "done" ? "Keep training" : xp === 0 ? "Start" : "Continue"}
          <span className="font-s text-s">{step.cta}</span>
        </LinkButton>
      </div>
    </div>
  );
}
