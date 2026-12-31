"use client";

import { useEffect, useState, type ReactNode } from "react";
import { bossById, lessonById, type BossChallenge } from "@/content/academy";
import { WORLDS, worldOf } from "@/content/academy/worlds";
import { bossStatus, nextRecommended, tierProgress } from "@/domain/academy/progression";
import { drill, type Kit } from "@/domain/academy/drills";
import { trial, TRIAL } from "@/domain/training/practice";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { Character, Count, Hero, Token } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import { Lamps, readFromTop, SAYS, Speech, Talk } from "@/components/ui/Stage";
import TaskStage from "@/components/ui/TaskStage";
import Moments, { Burst } from "@/features/home/Moments";
import { useKit } from "./useKit";

const map = <LinkButton href="/academy">To the map</LinkButton>;

/** Vera's trial at the end of a world: ten new tasks from all its lessons, one try each. */
export default function BossScreen({ bossId }: { bossId: string }) {
  const { completed, bossCleared, hydrated } = useProfileStore();
  const boss = bossById(bossId);
  const world = worldOf(boss?.tier ?? 0);
  const lessons = world.lessons.map((l) => l.id);
  const kit = useKit(lessons);
  const [order, setOrder] = useState<string[] | null>(null); // which lesson each task comes from, once the trial has begun
  const [tries, setTries] = useState<boolean[]>([]);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (order) readFromTop();
  }, [at, order]);

  if (!boss) return <Notice who="vera" art="stage-stones" title="No trial here" action={<LinkButton tone="gold" href="/academy">To the Academy</LinkButton>}>Every world ends with a trial, but none has this address.</Notice>;
  if (!hydrated) return <Waiting />;
  const state = academyStateFrom(completed, bossCleared);
  const status = bossStatus(bossId, state);
  const next = nextRecommended(state);
  const { done, total } = tierProgress(world.tier, state);
  const early = status === "ready" && done < total;
  if (status === "locked")
    return <Notice who="vera" art="stage-stones" mood="smug" title="The gate is shut" action={<><LinkButton tone="gold" href={next.href}>{next.cta}</LinkButton>{map}</>}>{world.name} opens with the trial of {worldOf(world.tier - 1).name}. Pass that one first, then we will see.</Notice>;

  const begin = () => { setOrder(trial(lessons, Math.random)); setTries([]); setAt(0); };
  const right = tries.filter(Boolean).length;
  if (order && at === TRIAL.tasks) return <Verdict boss={boss} missed={[...new Set(order.filter((_, i) => !tries[i]))]} right={right} again={begin} />;
  if (order && !kit) return <Waiting />;
  const bar = (
    <StageBar exit="/academy" exitLabel="Leave the trial">
      <h1>{boss.title}</h1>
      {order ? <Lamps label={`Task ${at + 1} of ${TRIAL.tasks}, ${right} right so far`} states={order.map((_, i) => (i < tries.length ? (tries[i] ? "good" : "bad") : i === at ? "now" : "next"))} /> : null}
    </StageBar>
  );
  if (order)
    return (
      <Exam key={at} lesson={order[at]} kit={kit!} bar={bar} onAnswer={(good) => setTries([...tries, good])}>
        <Button tone="gold" onClick={() => setAt(at + 1)}>{at + 1 < TRIAL.tasks ? "Next task" : "Finish the trial"}</Button>
      </Exam>
    );
  return (
    <Talk bar={bar} art="stage-stones" figures={<Character who="vera" mood={status === "completed" ? "happy" : "smug"} />}>
      <Speech who="vera" title={status === "completed" ? "You again" : early ? "In a hurry?" : "So you made it here"}>
        <p>{TRIAL.tasks} tasks on the board, one try each. Get {TRIAL.pass} right{status === "completed" ? " once more, just for the fun of it." : ` and ${WORLDS[world.tier + 1] ? `the gate to ${worldOf(world.tier + 1).name} opens` : "the Academy has nothing left to test you on"}.`}</p>
        {early ? <p className="mt-1">{total - done === 1 ? "One lesson here still waits" : `${total - done} lessons here still wait`} for you. Show me that you don&apos;t need {total - done === 1 ? "it" : "them"}.</p> : null}
        {status === "completed" ? null : <p className="mt-2 flex flex-wrap items-center gap-x-4"><span>+{boss.xpReward} XP</span><Count icon="coin" what="+50 coins">+50</Count><Count icon="token" what="+1 token">+1</Count></p>}
      </Speech>
      <Button tone="gold" onClick={begin}>Begin the trial</Button>
      {status === "completed" || early ? <LinkButton href={next.href}>{next.cta}</LinkButton> : null}
    </Talk>
  );
}

function Exam({ lesson, kit, bar, onAnswer, children }: { lesson: string; kit: Kit; bar: ReactNode; onAnswer: (right: boolean) => void; children: ReactNode }) {
  const [task] = useState(() => drill(lesson, { ...kit, short: true }));
  return <TaskStage trial task={task} bar={bar} art="stage-stones" who="vera" action={children} onMiss={() => onAnswer(false)} onDone={() => onAnswer(true)} />;
}

function Verdict({ boss, missed, right, again }: { boss: BossChallenge; missed: string[]; right: number; again: () => void }) {
  const { bossCleared, completeBoss } = useProfileStore();
  const hero = useHero();
  const [first] = useState(!bossCleared[boss.id]);
  const passed = right >= TRIAL.pass;
  const next = WORLDS[boss.tier + 1];
  useEffect(() => {
    (passed ? fx.win : fx.lose)();
    void completeBoss(boss.id, passed, right, TRIAL.tasks);
    readFromTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the trial ends
  }, []);
  return (
    <Talk
      bar={<StageBar exit="/academy" exitLabel="Leave the trial"><h1>{boss.title}</h1></StageBar>}
      art="stage-stones"
      figures={passed ? <><Character who="vera" mood="happy" /><Hero {...hero} mood="happy" className="cheer" /><Burst count={36} /></> : <><Character who="vera" mood="think" /><Hero {...hero} mood="sad" /></>}
    >
      <section id={SAYS} tabIndex={-1} className="box p-4 text-center">
        <h2 className="text-l">{passed ? "Trial passed" : "Not yet"}</h2>
        <p className="mt-1 text-soft">{right} of {TRIAL.tasks} right{passed ? "" : `. You need ${TRIAL.pass}.`}</p>
        {passed && first ? <p className="mt-3 flex flex-wrap justify-center gap-x-6 text-m"><span>+{boss.xpReward} XP</span><Count icon="coin" size={16} what="+50 coins">+50</Count><Token /></p> : null}
      </section>
      {passed ? (
        <div className="grid gap-2">
          <LinkButton tone="gold" href={next ? "/academy" : "/puzzles"}>{next ? `Enter ${next.name}` : "On to the puzzles"}</LinkButton>
          <Button onClick={again}>Take it again</Button>
        </div>
      ) : (
        <>
          <section className="box p-3">
            <h3 className="text-soft">Look at these again</h3>
            <ul className="evenly mt-1 gap-1">
              {missed.map((id) => <li key={id} className="grid"><LinkButton small href={`/academy/${id}`}>{lessonById(id)!.title}</LinkButton></li>)}
            </ul>
          </section>
          <div className="grid gap-2"><Button tone="gold" onClick={again}>Try again</Button>{map}</div>
        </>
      )}
      {passed ? <Moments /> : null}
    </Talk>
  );
}
