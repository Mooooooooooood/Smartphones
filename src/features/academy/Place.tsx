"use client";

import { useEffect } from "react";
import type { Lesson } from "@/content/academy";
import { worldOf } from "@/content/academy/worlds";
import { THEME_LABELS } from "@/content/puzzles";
import { nextRecommended } from "@/domain/academy/progression";
import { dayOf, isDue, SKILL, STAGES, stageOf, toGrow, type ReviewCard } from "@/domain/training/srs";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { Building, Count, Hero, Token } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton } from "@/components/ui/controls";
import { SAYS, Talk } from "@/components/ui/Stage";
import Moments, { Burst } from "@/features/home/Moments";

/** What has just happened: the lesson is finished for the first time, or its small game is over. `before`: how high the building stood; `token`: whether it brought one. */
export interface News { what: "camp" | "won" | "rest"; before: number; token: boolean }

/** What the building waits for. */
export function outlook(stage: number, card: ReviewCard | undefined): string {
  if (!card) return "Win its small game, and the camp becomes a hut.";
  if (isDue(card)) return "The windows are dark. Win the game, and they light up again.";
  const day = dayOf(card.dueAt);
  const wins = toGrow(stage, card);
  if (!wins) return `Nothing here grows higher. It asks for you again ${day}.`;
  return `Win again ${day}${wins > 1 ? `. ${wins} wins make it a ${STAGES[stage + 1].toLowerCase()}.` : `, and it becomes a ${STAGES[stage + 1].toLowerCase()}.`}`;
}

/** A finished lesson: the building it has become, and the way on. */
export default function Place({ lesson, news, onPlay, onAgain }: { lesson: Lesson; news: News | null; onPlay: () => void; onAgain: () => void }) {
  const { completed, bossCleared, cards, attemptedPuzzleIds } = useProfileStore();
  const hero = useHero();
  const card = cards[SKILL + lesson.id];
  const stage = stageOf(true, card);
  const dark = Boolean(card && isDue(card));
  const grown = news && news.what !== "rest" && stage > news.before;
  const next = nextRecommended(academyStateFrom(completed, bossCleared));
  useEffect(() => { if (grown) fx.win(); }, [grown]);
  const again = news?.what === "rest";
  const play = !card || dark || again;
  const first = news?.what === "camp" && !Object.keys(attemptedPuzzleIds).length;
  return (
    <Talk
      bar={<StageBar exit="/academy" exitLabel="Leave the lesson"><h1>{lesson.title}</h1></StageBar>}
      art={`world-${worldOf(lesson.tier).art}`}
      figures={
        <>
          <Hero {...hero} mood={again ? "think" : "happy"} className={grown ? "cheer" : ""} />
          <span className={`relative grid place-items-center ${grown ? "arrive" : ""}`}><Building world={lesson.tier} stage={stage} dark={dark} big />{grown ? <Burst /> : null}</span>
        </>
      }
    >
      <section id={SAYS} tabIndex={-1} className="box p-4 text-center">
        <h2 className="text-l">{grown ? `${STAGES[stage]} built` : again ? "Not in a row yet" : news ? "You still know it" : STAGES[stage]}</h2>
        <p className="mt-1 text-soft">{again ? "Six tasks are plenty. Take a break, or try once more." : first ? "Next, find a move all by yourself. The small game that makes this camp a hut can wait." : outlook(stage, card)}</p>
        {news?.what === "camp" ? <p className="mt-3 flex flex-wrap justify-center gap-x-6 text-m"><span>+{lesson.xpReward} XP</span><Count icon="coin" size={16} what="+10 coins">+10</Count><Token /></p>
          : news?.token ? <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3">It still held after a week.<Token /></p> : null}
      </section>
      <div className="grid gap-2">
        {first ? <><LinkButton tone="gold" href="/puzzles?climb=1">Your first puzzle</LinkButton><Button onClick={onPlay}>Play the game</Button></>
          : play ? <Button tone="gold" onClick={onPlay}>{again ? "Once more" : "Play the game"}</Button>
          : <LinkButton tone="gold" href={next.href} className="flex-col !gap-0">Continue<small className="text-s font-s">{next.cta}</small></LinkButton>}
        <div className="evenly gap-2">
          <LinkButton small href="/academy">Map</LinkButton>
          {news ? null : <Button small onClick={onAgain}>The lesson again</Button>}
          {play ? null : <Button small onClick={onPlay}>Play again</Button>}
          {play || !news || !lesson.theme ? null : <LinkButton small href={`/puzzles?theme=${lesson.theme}`}>Puzzles: {THEME_LABELS[lesson.theme]}</LinkButton>}
        </div>
      </div>
      <Moments />
    </Talk>
  );
}
