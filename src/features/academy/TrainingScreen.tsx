"use client";

import { useEffect, useState, type ReactNode } from "react";
import { lessonById } from "@/content/academy";
import { worldOf } from "@/content/academy/worlds";
import { nextRecommended } from "@/domain/academy/progression";
import { drill, type Kit } from "@/domain/academy/drills";
import { training } from "@/domain/training/practice";
import { dayOf, dueSkills, nextDue, SKILL, STAGES, stageOf } from "@/domain/training/srs";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { Character, Hero, Sign, Token } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import { Lamps, readFromTop, SAYS, Talk } from "@/components/ui/Stage";
import TaskStage from "@/components/ui/TaskStage";
import Moments, { Burst } from "@/features/home/Moments";
import { useKit } from "./useKit";

const WHO = "bramble"; // the rook looks after the buildings
const TITLE = "Today's training";

/** What was learned before, in new tasks: mixed, and without a word about the lesson they come from. */
export default function TrainingScreen() {
  const hydrated = useProfileStore((s) => s.hydrated);
  const [round, setRound] = useState(0);
  return hydrated ? <Round key={round} again={() => setRound(round + 1)} /> : <Waiting />;
}

function Round({ again }: { again: () => void }) {
  const { cards, completed, bossCleared, recordSkill } = useProfileStore();
  const [before] = useState(cards);
  const [order] = useState(() => training(dueSkills(cards)));
  const kit = useKit(order);
  const [tries, setTries] = useState<boolean[]>([]);
  const [at, setAt] = useState(0);
  /** The skills that have held for a week and brought a token. */
  const [held, setHeld] = useState<string[]>([]);
  const hero = useHero();
  const next = nextRecommended(academyStateFrom(completed, bossCleared));
  const over = order.length > 0 && at === order.length;
  useEffect(() => {
    if (at) readFromTop();
    if (over) fx.win();
  }, [at, over]);

  if (!order.length) {
    const day = nextDue(cards, undefined, SKILL);
    return <Notice who={WHO} art="world-snow" mood="happy" title="All windows are lit" action={<><LinkButton tone="gold" href={next.href}>{next.cta}</LinkButton><LinkButton href="/academy">To the map</LinkButton></>}>{day ? `The next building asks for you ${dayOf(day)}.` : "Win the small game at the end of a lesson, and it comes back here the next day."}</Notice>;
  }
  if (!kit) return <Waiting />;
  const art = `world-${worldOf(lessonById(order[0])!.tier).art}`;
  const lamps = (label: string) => <Lamps label={label} states={order.map((_, i) => (i < tries.length ? (tries[i] ? "good" : "bad") : i === at ? "now" : "next"))} />;
  const right = tries.filter(Boolean).length;

  if (!over) {
    const half = order.length / 2;
    return (
      <Exercise
        key={at}
        lesson={order[at]}
        kit={kit}
        art={art}
        bar={<StageBar exit="/academy" exitLabel="Leave the training"><h1>{TITLE}</h1>{lamps(`Task ${at + 1} of ${order.length}`)}</StageBar>}
        onDone={(clean) => {
          setTries([...tries, clean]);
          // One miss, and the skill comes back tomorrow; both right, and it rests longer.
          const other = at < half ? undefined : tries[at - half];
          if (clean ? other : other !== false) void recordSkill(order[at], clean).then((token) => { if (token) setHeld((ids) => [...ids, order[at]]); });
        }}
      >
        <Button tone="gold" onClick={() => setAt(at + 1)}>{at + 1 < order.length ? "Next" : "How did it go?"}</Button>
      </Exercise>
    );
  }
  return (
    <Talk
      bar={<StageBar exit="/academy" exitLabel="Leave the training"><h1>{TITLE}</h1></StageBar>}
      art={art}
      figures={<><Character who={WHO} mood="happy" /><Hero {...hero} mood="happy" className="cheer" /><Burst /></>}
    >
      <section id={SAYS} tabIndex={-1} className="box p-4">
        <h2 className="text-center text-l">{right} of {order.length} at first sight</h2>
        {lamps(`${right} right, ${order.length - right} wrong`)}
        <ul className="mt-3 grid gap-2">
          {[...new Set(order)].map((id) => {
            const [then, now] = [before, cards].map((c) => stageOf(true, c[SKILL + id]));
            const good = order.every((o, i) => o !== id || tries[i]);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-4">
                <span className="flex items-center gap-2"><Sign name={good ? "check" : "again"} className={good ? "text-good" : "text-soft"} />{lessonById(id)!.title}{now > then ? <span className="text-gold">Now a {STAGES[now].toLowerCase()}</span> : null}{held.includes(id) ? <Token /> : null}</span>
                <span className="text-soft">back {dayOf(cards[SKILL + id].dueAt)}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="evenly gap-2">
        <LinkButton href="/">Stop here</LinkButton>
        {dueSkills(cards).length ? <Button onClick={again}>More training</Button> : <LinkButton href={next.href}>{next.cta}</LinkButton>}
      </div>
      <Moments />
    </Talk>
  );
}

function Exercise({ lesson, kit, bar, art, onDone, children }: { lesson: string; kit: Kit; bar: ReactNode; art: string; onDone: (clean: boolean) => void; children: ReactNode }) {
  const [task] = useState(() => drill(lesson, { ...kit, short: true }));
  return <TaskStage task={task} bar={bar} art={art} who={WHO} action={children} onDone={onDone} />;
}
