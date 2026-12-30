"use client";

import { useEffect, useState } from "react";
import type { PieceSymbol, Square } from "chess.js";
import { ALL_LESSONS, lessonById, type Lesson } from "@/content/academy";
import { worldOf } from "@/content/academy/worlds";
import { CAST } from "@/content/guides";
import { THEME_LABELS } from "@/content/puzzles/beginner";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { lessonStatus, nextRecommended } from "@/domain/academy/progression";
import { lessonSteps } from "@/domain/academy/lessonRun";
import { hasBoard, isMoveCorrect, isTapCorrect, type LessonStep } from "@/domain/academy/lessonSteps";
import { boardOf } from "@/domain/chess/men";
import { fx } from "@/lib/feedback";
import { Character, Hero, Icon, Sign } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import Stage, { Caption, Lamps, Note, readFromTop, SAYS, Speech, Talk } from "@/components/ui/Stage";
import Moments, { Burst } from "@/features/home/Moments";

export default function LessonScreen({ lessonId }: { lessonId: string }) {
  const { completed, bossCleared, hydrated } = useProfileStore();
  const lesson = lessonById(lessonId);
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (at) readFromTop();
  }, [at]);

  if (!lesson) return <Notice title="No lesson here" action={<LinkButton tone="gold" href="/academy">To the Academy</LinkButton>}>The Academy has {ALL_LESSONS.length} lessons, but none at this address.</Notice>;
  if (!hydrated) return <Waiting />;
  const state = academyStateFrom(completed, bossCleared);
  if (!finished && lessonStatus(lesson, state) === "locked") {
    const next = nextRecommended(state);
    return <Notice title="Not open yet" action={<><LinkButton tone="gold" href={next.href}>{next.cta}</LinkButton><LinkButton href="/academy">To the Academy</LinkButton></>}>“{lesson.title}” opens when you have finished what comes before it.</Notice>;
  }
  if (finished) return <Done lesson={lesson} stars={missed ? 2 : 3} />;

  const steps = lessonSteps(lesson);
  const bar = (
    <StageBar exit="/academy" exitLabel="Leave the lesson">
      <h1>{lesson.title}</h1>
      <Lamps label={`Step ${at + 1} of ${steps.length}`} states={steps.map((_, i) => (i < at ? "good" : i === at ? "now" : "next"))} />
    </StageBar>
  );
  return (
    <Step
      key={at}
      step={steps[at]}
      lesson={lesson}
      bar={bar}
      onMiss={() => setMissed(true)}
      onBack={at ? () => setAt(at - 1) : undefined}
      onNext={() => (at + 1 < steps.length ? setAt(at + 1) : setFinished(true))}
    />
  );
}

function Step({ step, lesson, bar, onMiss, onBack, onNext }: { step: LessonStep; lesson: Lesson; bar: React.ReactNode; onMiss: () => void; onBack?: () => void; onNext: () => void }) {
  const [done, setDone] = useState<string | null>(null); // the right square, move or answer
  const [misses, setMisses] = useState<string[]>([]);
  const [asked, setAsked] = useState(false);
  const [after, setAfter] = useState<{ fen: string; from: string; to: string } | null>(null);
  const who = CAST[("guide" in step && step.guide) || lesson.guide || "bishop"];
  const mood = done ? "happy" : misses.length ? "think" : "idle";
  const wrong = misses.at(-1);
  const art = `world-${worldOf(lesson.tier).art}`;

  function answer(what: string, right: boolean, wait = 0) {
    if (done) return;
    if (right) {
      setDone(what);
      setTimeout(fx.correct, wait);
    } else {
      setMisses([...misses, what]);
      onMiss();
      fx.wrong();
    }
  }
  const back = onBack ? <Button small className="min-w-24" onClick={onBack}>Back</Button> : null;
  const on = <Button tone="gold" onClick={onNext}>Continue</Button>;

  if (hasBoard(step)) {
    // After the second miss the piece or the square lights up by itself, after the third the whole way.
    const hint = asked || misses.length > 1;
    const marks: Record<string, Mark> = {};
    if (step.type === "board-demo") for (const sq of step.highlights ?? []) marks[sq] = "show";
    else {
      if (hint && !done) {
        if (step.type === "make-move") {
          const [move] = [step.correctUci].flat();
          marks[move.slice(0, 2)] = "hint";
          if (misses.length > 2) marks[move.slice(2, 4)] = "ring";
        } else marks[step.targets[0]] = "ring";
      }
      if (wrong) marks[wrong] = "bad";
      if (done) marks[done] = "good";
    }
    const text = "hint" in step ? step.hint : undefined;
    const reason = "failureText" in step ? step.failureText : undefined;
    return (
      <Stage
        bar={bar}
        art={art}
        who={who}
        mood={mood}
        line={step.prompt}
        board={
          <Board
            fen={after?.fen ?? step.fen}
            last={after}
            flipped={step.orientation === "black"}
            marks={marks}
            label={step.prompt}
            onTap={step.type === "tap-square" || step.type === "tap-piece" ? (sq) => answer(sq, isTapCorrect(step, sq)) : undefined}
            canMove={step.type === "make-move" && !done ? "both" : null}
            onMove={step.type === "make-move" ? (from: Square, to: Square, promotion?: PieceSymbol) => {
              const right = isMoveCorrect(step, from + to + (promotion ?? ""));
              if (right) {
                const game = boardOf(step.fen);
                game.move({ from, to, promotion });
                setAfter({ fen: game.fen(), from, to });
              }
              answer(to, right, 260);
              return right;
            } : undefined}
          />
        }
      >
        {done ? <Note tone="good" title="Right" action={on}>{"successText" in step ? step.successText : null}</Note>
          : asked ? <Note tone="hint" title="Hint">{text ?? "Look at the lit square."}</Note>
          : misses.length ? <Note tone="bad" title="Not quite">{reason ?? text ?? "Look at the board once more."}</Note>
          : <Caption>{step.type === "board-demo" ? step.caption : step.type === "make-move" ? "Tap a piece, then the square it should go to." : "Tap the board to answer."}</Caption>}
        {done ? null : (
          <div className="flex gap-2">
            {back}
            {step.type === "board-demo" ? <div className="grid flex-1">{on}</div> : <Button small className="flex-1" onClick={() => setAsked(true)}><Icon name="bulb" size={12} />Hint</Button>}
          </div>
        )}
      </Stage>
    );
  }

  const figures = <Character who={who} mood={step.type === "intro" ? "happy" : mood} />;
  if (step.type === "intro" || step.type === "explain")
    return (
      <Talk bar={bar} art={art} figures={figures}>
        <Speech who={who} title={step.title}>
          <p>{step.text}</p>
          {"points" in step && step.points ? <ul className="mt-2 grid gap-1">{step.points.map((p) => <li key={p} className="flex gap-2"><Sign name="check" className="mt-0.5 text-[#1f7a4d]" /><span>{p}</span></li>)}</ul> : null}
        </Speech>
        <div className="flex gap-2">{onBack ? <Button className="w-24" onClick={onBack}>Back</Button> : null}<div className="grid flex-1">{on}</div></div>
      </Talk>
    );

  const choices = step.type === "true-false" ? ["True", "False"] : step.choices;
  const correct = step.type === "true-false" ? (step.answer ? 0 : 1) : step.correctIndex;
  return (
    <Talk bar={bar} art={art} figures={figures}>
      <Speech who={who}><p className={step.prompt.length > 90 ? "" : "text-m"}>{step.prompt}</p></Speech>
      <Choices choices={choices} done={done} misses={misses} onPick={(i) => answer(String(i), i === correct)} />
      {done ? <Note tone="good" title="Right" action={on}>{step.successText}</Note> : (
        <div className="flex min-h-11 items-center gap-3">{back}<p role="status" className={misses.length ? "box caption !text-bad" : ""}>{misses.length ? "Not quite. Try another answer." : null}</p></div>
      )}
    </Talk>
  );
}

/** Answers to choose from. What was wrong stays crossed out. */
export function Choices({ choices, done, misses, onPick }: { choices: string[]; done: string | null; misses: string[]; onPick: (i: number) => void }) {
  return (
    <div className="grid gap-1">
      {choices.map((c, i) => {
        const right = done === String(i);
        const wrong = misses.includes(String(i));
        return (
          <Button key={c} small className={`!justify-start !text-left ${right ? "box-good" : wrong ? "box-bad" : ""}`} disabled={Boolean(done) || wrong} onClick={() => onPick(i)}>
            <span className="grid w-[calc(12*var(--px))] shrink-0 place-items-center text-soft">{right ? <Sign name="check" className="text-good" label="Right" /> : wrong ? <Sign name="close" className="text-bad" label="Wrong" /> : "ABCDE"[i]}</span>
            <span className="flex-1">{c}</span>
          </Button>
        );
      })}
    </div>
  );
}

function Done({ lesson, stars }: { lesson: Lesson; stars: number }) {
  const { completed, bossCleared, completeLesson } = useProfileStore();
  const [first] = useState(!completed[lesson.id]);
  const hero = useHero();
  useEffect(() => {
    fx.win();
    if (first) void completeLesson(lesson.id, lesson.xpReward, stars);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the lesson ends
  }, []);
  const next = nextRecommended(academyStateFrom({ ...completed, [lesson.id]: completed[lesson.id] ?? { stars } }, bossCleared));
  const theme = lesson.relatedPuzzleTheme;
  return (
    <Talk
      bar={<StageBar exit="/academy" exitLabel="Leave the lesson"><h1>{lesson.title}</h1></StageBar>}
      art={`world-${worldOf(lesson.tier).art}`}
      figures={<><Character who={CAST[lesson.guide ?? "bishop"]} mood="happy" className="cheer" /><Hero {...hero} mood="happy" className="cheer" style={{ animationDelay: "0.15s" }} /><Burst /></>}
    >
      <section id={SAYS} tabIndex={-1} className="box p-4 text-center">
        <h2 className="text-l">Lesson mastered</h2>
        <p className="mt-2 flex justify-center gap-2" role="img" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? "arrive" : "unlit"} style={{ animationDelay: `${n * 0.18}s` }}><Icon name="star" size={24} /></span>)}
        </p>
        {first ? (
          <p className="mt-3 flex justify-center gap-6 text-m"><span>+{lesson.xpReward} XP</span><span className="flex items-center gap-1"><Icon name="coin" label="Coins" />+10</span></p>
        ) : (
          <p className="mt-3 text-soft">You have earned this one before.</p>
        )}
      </section>
      <div className="grid gap-2">
        <LinkButton tone="gold" href={next.href} className="flex-col !gap-0">Continue<small className="text-s font-s">{next.cta}</small></LinkButton>
        <div className="evenly gap-2">
          <LinkButton small href="/academy">Map</LinkButton>
          {theme ? <LinkButton small href={`/puzzles?theme=${theme}`}>Practise: {THEME_LABELS[theme]}</LinkButton> : null}
        </div>
      </div>
      <Moments />
    </Talk>
  );
}
