"use client";

import { useEffect, useState } from "react";
import { THEME_INTROS, THEME_LABELS, type PuzzleTheme } from "@/content/puzzles/beginner";
import { PUZZLE_COINS, useProfileStore } from "@/state/profileStore";
import { puzzleById, usePuzzleStore, type PuzzleMode } from "@/state/puzzleStore";
import { fx } from "@/lib/feedback";
import { Character, Hero, Icon } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import Stage, { Caption, Lamps, Note, readFromTop, SAYS, Talk } from "@/components/ui/Stage";
import Moments, { Burst } from "@/features/home/Moments";
import { Standing } from "./PuzzleHub";

const TITLES: Record<PuzzleMode, string> = { climb: "Climb", daily: "Puzzle of the day", review: "Your mistakes", practice: "" };
const ART = "world-autumn";
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

export default function PuzzleSet({ mode, theme }: { mode: PuzzleMode; theme?: PuzzleTheme }) {
  const { start, queue, index, tries, fen, last, status, missedTo, hinted, result, bonus, submitMove, showHint, next } = usePuzzleStore();
  const { consumables, consumeItem, puzzleRating } = useProfileStore();
  const [empty, setEmpty] = useState<"hint" | "skip" | null>(null);
  useEffect(() => { void start(mode, theme); }, [start, mode, theme]);
  useEffect(() => { if (index) readFromTop(); }, [index]);

  if (!queue) return <Waiting />;
  if (!queue.length)
    return (
      <Notice who="gallop" mood="happy" title="Nothing waiting" action={<><LinkButton tone="gold" href="/puzzles?climb=1">Climb</LinkButton><LinkButton href="/puzzles">All puzzles</LinkButton></>}>
        What you missed comes back on its day, or you have solved it since.
      </Notice>
    );
  const title = theme ? THEME_LABELS[theme] : TITLES[mode];
  if (index >= queue.length) return <Rest title={title} again={() => void start(mode, theme)} />;

  const puzzle = puzzleById(queue[index]);
  const solved = status === "correct";
  const side = puzzle.sideToMove;
  const marks: Record<string, Mark> = {};
  if (hinted && !solved) marks[puzzle.correctUci.slice(0, 2)] = "hint";
  if (missedTo) marks[missedTo] = "bad";
  if (solved && last) marks[last.to] = "good";
  const left = { hint: consumables["consumable-hint"] ?? 0, skip: consumables["consumable-skip"] ?? 0 };
  const use = async (what: "hint" | "skip") => {
    if (!(await consumeItem(`consumable-${what}`))) return setEmpty(what);
    setEmpty(null);
    (what === "hint" ? showHint : next)();
  };
  const coins = (result?.firstSolve ? PUZZLE_COINS : 0) + bonus;
  const gained = result ? [`+${result.xpAwarded} XP`, `rating ${signed(result.ratingAfter - result.ratingBefore)}`].filter((g) => !/[+ ]0\b/.test(g)) : [];
  return (
    <Stage
      bar={
        <StageBar exit="/puzzles" exitLabel="Leave the puzzles" right={<span className="flex items-center gap-1 pr-2"><Icon name="trophy" size={12} label="Rating" />{puzzleRating}</span>}>
          <h1>{title}</h1>
          {queue.length > 1 ? <Lamps label={`Puzzle ${index + 1} of ${queue.length}`} states={queue.map((_, i) => (i < tries.length ? (tries[i] ? "good" : "bad") : i === index ? "now" : "next"))} /> : null}
        </StageBar>
      }
      art={ART}
      who="gallop"
      mood={solved ? "happy" : status === "wrong" ? "think" : "idle"}
      line={solved ? puzzle.explanation : `${side === "w" ? "White" : "Black"} to move. ${theme ? THEME_INTROS[theme] : "Find the move that wins."}`}
      board={
        <Board
          fen={fen}
          last={last}
          flipped={side === "b"}
          marks={marks}
          canMove={solved ? null : side}
          label={`Puzzle, ${side === "w" ? "White" : "Black"} to move.`}
          onMove={(from, to, promotion) => {
            const right = submitMove(from, to, promotion);
            if (right) setTimeout(fx.correct, 260);
            else fx.wrong();
            return right;
          }}
        />
      }
    >
      {solved ? (
        <Note
          tone="good"
          title="Solved"
          action={mode === "daily" ? <><LinkButton tone="gold" href="/puzzles?climb=1">Climb on</LinkButton><LinkButton small href="/puzzles">All puzzles</LinkButton></> : <Button tone="gold" onClick={next}>{index + 1 < queue.length ? "Next puzzle" : "How did it go?"}</Button>}
        >
          <span className="flex min-h-6 flex-wrap items-center gap-x-4">{gained.map((g) => <span key={g}>{g}</span>)}{coins ? <span className="flex items-center gap-1"><Icon name="coin" size={12} label="Coins" />+{coins}</span> : null}</span>
        </Note>
      ) : (
        <>
          {empty ? <Note tone="hint" title={`No ${empty}s left`}>The shop has more. Tap your coins on the Puzzles page.</Note>
            : status === "wrong" && missedTo ? <Note tone="bad" title="Not that one">There is something stronger here. The board is as it was.</Note>
            : hinted ? <Note tone="hint" title="Hint">{puzzle.hint ?? "The lit piece makes the move."}</Note>
            : <Caption>Difficulty {puzzle.rating}</Caption>}
          <div className="evenly gap-2">
            <Button small aria-disabled={hinted} onClick={() => !hinted && use("hint")}><Icon name="bulb" size={12} />Hint ({left.hint})</Button>
            {queue.length > 1 ? <Button small onClick={() => use("skip")}>Skip ({left.skip})</Button> : null}
          </div>
        </>
      )}
      {solved && mode === "daily" ? <Moments /> : null}
    </Stage>
  );
}

/** The end of a set: what it brought, and a free choice to go on or stop. */
function Rest({ title, again }: { title: string; again: () => void }) {
  const { tries, ratingAtStart } = usePuzzleStore();
  const { puzzleRating } = useProfileStore();
  const hero = useHero();
  const right = tries.filter(Boolean).length;
  const well = right * 2 >= tries.length;
  useEffect(() => { if (well) fx.win(); }, [well]);
  return (
    <Talk
      bar={<StageBar exit="/puzzles" exitLabel="Leave the puzzles"><h1>{title}</h1></StageBar>}
      art={ART}
      figures={<><Character who="gallop" mood="happy" /><Hero {...hero} mood={well ? "happy" : "think"} className={well ? "cheer" : ""} />{well ? <Burst /> : null}</>}
    >
      <section id={SAYS} tabIndex={-1} className="box p-4 text-center">
        <h2 className="text-l">{right} of {tries.length} at first sight</h2>
        <Lamps label={`${right} right, ${tries.length - right} wrong`} states={tries.map((t) => (t ? "good" : "bad"))} />
        <p className="mt-2 text-soft">{right < tries.length ? "Every miss is one you will see sooner next time." : "Not one miss. The next ones are harder."}</p>
      </section>
      <Standing change={puzzleRating - ratingAtStart} />
      <div className="evenly gap-2">
        <LinkButton href="/puzzles">Stop here</LinkButton>
        <Button tone="gold" onClick={again}>Ten more</Button>
      </div>
      <Moments />
    </Talk>
  );
}
