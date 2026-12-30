"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ALL_LESSONS, lessonById, type Lesson, type Step } from "@/content/academy";
import { worldOf } from "@/content/academy/worlds";
import { CAST } from "@/content/guides";
import { lessonStatus, nextRecommended } from "@/domain/academy/progression";
import { boardOf } from "@/domain/chess/men";
import { play } from "@/domain/puzzles/explain";
import { SKILL, stageOf } from "@/domain/training/srs";
import { lessonAt } from "@/lib/choices";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { Character } from "@/components/ui/art";
import { StageBar } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import Stage, { Caption, Lamps, readFromTop, Speech, Talk } from "@/components/ui/Stage";
import TaskStage from "@/components/ui/TaskStage";
import Place, { type News } from "./Place";
import SmallGame from "./SmallGame";
import { useKit } from "./useKit";

/** Somebody explains, a board shows, the player does. Then the small game, and the place where the building stands. */
export default function LessonScreen({ lessonId }: { lessonId: string }) {
  const { completed, bossCleared, cards, hydrated, completeLesson, recordSkill } = useProfileStore();
  const lesson = lessonById(lessonId);
  const kit = useKit(lesson ? [lesson.id] : []);
  const [part, setPart] = useState<"steps" | "game" | "place" | null>(null);
  const [begun, reached] = lessonAt.useValue().split(":");
  const at = begun === lessonId && lesson?.steps[Number(reached)] ? Number(reached) : 0;
  const setAt = (n: number) => lessonAt.set(`${lessonId}:${n}`);
  const [news, setNews] = useState<News | null>(null);
  useEffect(() => {
    if (at) readFromTop();
  }, [at]);

  if (!lesson) return <Notice title="No lesson here" action={<LinkButton tone="gold" href="/academy">To the Academy</LinkButton>}>The Academy has {ALL_LESSONS.length} lessons, but none at this address.</Notice>;
  if (!hydrated) return <Waiting />;
  const state = academyStateFrom(completed, bossCleared);
  if (lessonStatus(lesson, state) === "locked") {
    const next = nextRecommended(state);
    return <Notice title="Not open yet" action={<><LinkButton tone="gold" href={next.href}>{next.cta}</LinkButton><LinkButton href="/academy">To the Academy</LinkButton></>}>“{lesson.title}” lies in {worldOf(lesson.tier).name}. The way there opens with the trial of {worldOf(lesson.tier - 1).name}.</Notice>;
  }

  const now = part ?? (completed[lesson.id] ? "place" : "steps");
  if (now === "place") return <Place lesson={lesson} news={news} onPlay={() => setPart("game")} onAgain={() => { setAt(0); setPart("steps"); }} />;
  if (now === "game") {
    const before = stageOf(true, cards[SKILL + lesson.id]);
    return kit ? <SmallGame lesson={lesson} kit={kit} onDecided={(won) => void recordSkill(lesson.id, won).then((token) => setNews({ what: won ? "won" : "rest", before, token }))} onEnd={() => setPart("place")} /> : <Waiting />;
  }

  const step = lesson.steps[at];
  const next = () => {
    if (at + 1 < lesson.steps.length) return setAt(at + 1);
    lessonAt.set("");
    setNews(completed[lesson.id] ? null : { what: "camp", before: 0, token: true });
    setPart("place");
    void completeLesson(lesson.id, lesson.xpReward);
  };
  if (step.kind === "win" && !kit) return <Waiting />;
  return (
    <Show
      key={at}
      step={step}
      lesson={lesson}
      bar={
        <StageBar exit="/academy" exitLabel="Leave the lesson">
          <h1>{lesson.title}</h1>
          <Lamps label={`Step ${at + 1} of ${lesson.steps.length}`} states={lesson.steps.map((_, i) => (i < at ? "good" : i === at ? "now" : "next"))} />
        </StageBar>
      }
      back={at ? <Button small onClick={() => setAt(at - 1)}>Back</Button> : null}
      on={<Button tone="gold" onClick={next}>Continue</Button>}
    />
  );
}

function Show({ step, lesson, bar, back, on }: { step: Step; lesson: Lesson; bar: ReactNode; back: ReactNode; on: ReactNode }) {
  const who = CAST[lesson.guide];
  const art = `world-${worldOf(lesson.tier).art}`;
  if (step.kind === "demo") return <Demo step={step} bar={bar} art={art} who={who} back={back} on={on} />;
  if (step.kind !== "talk") return <TaskStage task={step} bar={bar} art={art} who={who} action={on} foot={back} />;
  return (
    <Talk bar={bar} art={art} figures={<Character who={who} mood={back ? "idle" : "happy"} />}>
      <Speech who={who} title={step.title}><p>{step.text}</p></Speech>
      <div className="flex flex-wrap gap-2">{back}<div className="grid min-w-fit flex-1">{on}</div></div>
    </Talk>
  );
}

const BEAT = 900; // between two moves that are shown

/** A board that shows something by itself, and says at the end what it was. */
function Demo({ step: { ask, fen, show = [], line = [], note }, bar, art, who, back, on }: { step: Extract<Step, { kind: "demo" }>; bar: ReactNode; art: string; who: string; back: ReactNode; on: ReactNode }) {
  const [played, setPlayed] = useState(0);
  useEffect(() => {
    if (played === line.length) return;
    const t = setTimeout(() => setPlayed(played + 1), BEAT);
    return () => clearTimeout(t);
  }, [played, line.length]);
  const game = boardOf(fen);
  for (const uci of line.slice(0, played)) play(game, uci);
  const last = line[played - 1];
  return (
    <Stage
      bar={bar}
      art={art}
      who={who}
      line={ask}
      board={<Board fen={game.fen()} last={last ? { from: last.slice(0, 2), to: last.slice(2, 4) } : null} marks={Object.fromEntries(show.map((s) => [s, "show" as Mark]))} label={ask} />}
    >
      {/* The words keep their place from the start, so that no button jumps when they come. */}
      <div className={played < line.length ? "hush" : ""}><Caption>{note}</Caption></div>
      <p className="sr-only" role="status">{played < line.length ? "" : note}</p>
      <div className="flex flex-wrap gap-2">
        {back}
        {line.length ? <Button small aria-disabled={played < line.length} onClick={() => played === line.length && setPlayed(0)}>Watch again</Button> : null}
        <div className="grid min-w-fit flex-1">{on}</div>
      </div>
    </Stage>
  );
}
