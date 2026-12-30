"use client";

import { useEffect, useState } from "react";
import { bossById, lessonById, type BossChallenge } from "@/content/academy";
import { WORLDS, worldOf } from "@/content/academy/worlds";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { bossStatus, nextRecommended } from "@/domain/academy/progression";
import { fx } from "@/lib/feedback";
import { Character, Hero, Icon } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import { Lamps, Note, readFromTop, SAYS, Speech, Talk } from "@/components/ui/Stage";
import Moments, { Burst } from "@/features/home/Moments";
import { Choices } from "./LessonScreen";

const map = <LinkButton href="/academy">To the map</LinkButton>;

/** Vera's trial at the end of a world: a few questions, one answer each. */
export default function BossScreen({ bossId }: { bossId: string }) {
  const { completed, bossCleared, hydrated } = useProfileStore();
  const [at, setAt] = useState(-1); // -1: before the first question
  const [answers, setAnswers] = useState<number[]>([]);
  useEffect(() => {
    if (at >= 0) readFromTop();
  }, [at]);

  const boss = bossById(bossId);
  if (!boss) return <Notice who="vera" title="No trial here" action={<LinkButton tone="gold" href="/academy">To the Academy</LinkButton>}>Every world ends with a trial, but none has this address.</Notice>;
  if (!hydrated) return <Waiting />;
  const world = worldOf(boss.tier);
  const total = boss.questions.length;
  const state = academyStateFrom(completed, bossCleared);
  const status = bossStatus(bossId, state);
  if (status === "locked") {
    const next = nextRecommended(state);
    return <Notice who="vera" mood="smug" title="The gate is shut" action={<><LinkButton tone="gold" href={next.href}>{next.cta}</LinkButton>{map}</>}>Come back when you have finished all {world.lessons.length} lessons of {world.name}. Then we will see.</Notice>;
  }

  const right = answers.filter((a, i) => a === boss.questions[i].correctIndex).length;
  const again = () => { setAnswers([]); setAt(0); };
  if (at >= total) return <Verdict boss={boss} answers={answers} right={right} again={again} />;

  const bar = (
    <StageBar exit="/academy" exitLabel="Leave the trial">
      <h1>{boss.title}</h1>
      {at >= 0 ? <Lamps label={`Question ${at + 1} of ${total}, ${right} right so far`} states={boss.questions.map((q, i) => (i < answers.length ? (answers[i] === q.correctIndex ? "good" : "bad") : i === at ? "now" : "next"))} /> : null}
    </StageBar>
  );
  if (at < 0)
    return (
      <Talk bar={bar} art="stage-stones" figures={<Character who="vera" mood={status === "completed" ? "happy" : "smug"} />}>
        <Speech who="vera" title={status === "completed" ? "You again" : "So you made it here"}>
          <p>{total} questions, one answer each. Get {boss.passScore} right{status === "completed" ? " once more, just for the fun of it." : ` and ${world.tier + 1 < WORLDS.length ? `the gate to ${worldOf(world.tier + 1).name} opens` : "the Academy has nothing left to test you on"}.`}</p>
          {status === "completed" ? null : <p className="mt-2 flex items-center gap-4"><span>+{boss.xpReward} XP</span><span className="flex items-center gap-1"><Icon name="coin" size={12} label="Coins" />+50</span></p>}
        </Speech>
        <Button tone="gold" onClick={() => setAt(0)}>Begin the trial</Button>
        {status === "completed" ? <LinkButton href={nextRecommended(state).href}>{nextRecommended(state).cta}</LinkButton> : null}
      </Talk>
    );

  const question = boss.questions[at];
  const answer = answers[at];
  const given = answer !== undefined;
  const good = answer === question.correctIndex;
  return (
    <Talk bar={bar} art="stage-stones" figures={<Character who="vera" mood={!given ? "idle" : good ? "happy" : "think"} />}>
      <Speech who="vera"><p className={question.question.length > 90 ? "" : "text-m"}>{question.question}</p></Speech>
      <Choices choices={question.choices} done={given ? String(question.correctIndex) : null} misses={given && !good ? [String(answer)] : []} onPick={(i) => { setAnswers([...answers, i]); (i === question.correctIndex ? fx.correct : fx.wrong)(); }} />
      {given ? <Note tone={good ? "good" : "bad"} title={good ? "Right" : "Not this time"} action={<Button tone="gold" onClick={() => setAt(at + 1)}>{at + 1 < total ? "Next question" : "Finish trial"}</Button>} /> : null}
    </Talk>
  );
}

function Verdict({ boss, answers, right, again }: { boss: BossChallenge; answers: number[]; right: number; again: () => void }) {
  const { bossCleared, completeBoss } = useProfileStore();
  const hero = useHero();
  const [first] = useState(!bossCleared[boss.id]);
  const total = boss.questions.length;
  const passed = right >= boss.passScore;
  const next = WORLDS[boss.tier + 1];
  useEffect(() => {
    (passed ? fx.win : fx.lose)();
    void completeBoss(boss.id, passed, right, total);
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
        <p className="mt-1 text-soft">{right} of {total} right{passed ? "" : `. You need ${boss.passScore}.`}</p>
        {passed && first ? <p className="mt-3 flex justify-center gap-6 text-m"><span>+{boss.xpReward} XP</span><span className="flex items-center gap-1"><Icon name="coin" label="Coins" />+50</span></p> : null}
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
            <ul className="mt-1 grid">
              {boss.lessons.filter((_, i) => answers[i] !== boss.questions[i].correctIndex).map((id) => <li key={id}><LinkButton small href={`/academy/${id}`} className="!justify-start">{lessonById(id)!.title}</LinkButton></li>)}
            </ul>
          </section>
          <div className="grid gap-2"><Button tone="gold" onClick={again}>Try again</Button>{map}</div>
        </>
      )}
      {passed ? <Moments /> : null}
    </Talk>
  );
}
