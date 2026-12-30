"use client";

import { useState } from "react";
import type { Lesson } from "@/content/academy";
import { worldOf } from "@/content/academy/worlds";
import { CAST } from "@/content/guides";
import { drill, type Kit } from "@/domain/academy/drills";
import { inARow, toWin } from "@/domain/training/practice";
import { StageBar } from "@/components/ui/bars";
import { Button } from "@/components/ui/controls";
import { Lamps } from "@/components/ui/Stage";
import TaskStage from "@/components/ui/TaskStage";

/** One new task after the other, until three in a row are right at the first try. `onDecided` comes first: what is won stays won. */
export default function SmallGame({ lesson, kit, onDecided, onEnd }: { lesson: Lesson; kit: Kit; onDecided: (won: boolean) => void; onEnd: () => void }) {
  const [task, setTask] = useState(() => drill(lesson.id, kit));
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState<boolean[]>([]);
  const goal = toWin(task);
  const row = inARow(tries);
  const decided = (all: boolean[]) => inARow(all) === goal || all.length === 2 * goal;
  return (
    <TaskStage
      key={index}
      task={task}
      art={`world-${worldOf(lesson.tier).art}`}
      who={CAST[lesson.guide]}
      bar={
        <StageBar exit="/academy" exitLabel="Leave the game">
          <h1>{goal > 1 ? "Three in a row" : "The whole ending"}</h1>
          <Lamps label={`${row} of ${goal}`} states={Array.from({ length: goal }, (_, i) => (i < row ? "good" : i === row ? "now" : "next"))} />
        </StageBar>
      }
      gains={tries.length > index && goal > 1 ? <span>{row ? `${row} in a row` : "The count starts again"}</span> : null}
      action={<Button tone="gold" onClick={() => { if (decided(tries)) return onEnd(); setTask(drill(lesson.id, kit)); setIndex(index + 1); }}>{decided(tries) ? "Continue" : "Next"}</Button>}
      onDone={(clean) => {
        const all = [...tries, clean];
        setTries(all);
        if (decided(all)) onDecided(inARow(all) === goal);
      }}
    />
  );
}
