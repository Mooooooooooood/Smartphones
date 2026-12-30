"use client";

import { useEffect, useState } from "react";
import { loadPuzzles, THEME_INTROS, THEME_LABELS, type Puzzle, type PuzzleTheme } from "@/content/puzzles";
import { DAILY_PUZZLE_BONUS, dailyPuzzle, isDailyPuzzleDone, markDailyPuzzleDone } from "@/domain/training/dailyPuzzle";
import { climbSet } from "@/domain/training/ladder";
import { dueIds } from "@/domain/training/srs";
import type { Task } from "@/domain/training/task";
import { PAID_A_DAY } from "@/domain/training/daily";
import { useProfileStore, type PuzzleResult } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { Character, Count, Hero } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import { Caption, Lamps, readFromTop, SAYS, Talk } from "@/components/ui/Stage";
import TaskStage from "@/components/ui/TaskStage";
import Moments, { Burst } from "@/features/home/Moments";
import { Standing, useNextDue } from "./PuzzleHub";

export type PuzzleMode = "climb" | "practice" | "daily" | "review";
const TITLES: Record<PuzzleMode, string> = { climb: "Climb", daily: "Puzzle of the day", review: "Your mistakes", practice: "" };
const ART = "world-autumn";
const SET = 10; // about five minutes, then a natural place to stop
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const lamp = (right: boolean | null) => (right === null ? "next" : right ? "good" : "bad");

/** Beginners are told what to look for, others only in a set about one idea. */
const question = ({ fen, line, last, theme, rating }: Puzzle, named: boolean): Task => {
  const white = fen.split(" ")[1] === "w";
  return { kind: "move", fen, line, last, black: !white, ask: `${white ? "White" : "Black"} to move. ${named || rating < 400 ? THEME_INTROS[theme] : "Find the move that wins."}` };
};

/** One set of puzzles from the first to its summary. Another one is a new set with a new key. */
export default function PuzzleSet({ mode, theme, again }: { mode: PuzzleMode; theme?: PuzzleTheme; again: () => void }) {
  const { consumables, consumeItem, puzzleRating, recordPuzzle, addCoins } = useProfileStore();
  const [set, setSet] = useState<{ puzzles: Puzzle[]; rating: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState<(boolean | null)[]>([]); // right at the first try, for every puzzle so far; null: left out
  const [result, setResult] = useState<PuzzleResult & { bonus: number } | null>(null);
  const [noSkip, setNoSkip] = useState(false);
  useEffect(() => {
    let gone = false;
    void Promise.all([loadPuzzles(), useProfileStore.getState().hydrate()]).then(([book]) => {
      if (gone) return;
      const { puzzleRating: rating, attemptedPuzzleIds: attempted, solvedPuzzleIds: solved, cards } = useProfileStore.getState();
      setSet({
        rating,
        puzzles: mode === "daily" ? [dailyPuzzle(book, rating)]
          : mode === "review" ? dueIds(cards, attempted, solved).flatMap((id) => book.find(id) ?? []).slice(0, SET)
          : climbSet(theme ? book.puzzles.filter((p) => p.theme === theme) : book.puzzles, rating, attempted),
      });
    });
    return () => { gone = true; };
  }, [mode, theme]);
  useEffect(() => { if (index) readFromTop(); }, [index]);

  if (!set) return <Waiting />;
  if (!set.puzzles.length) return <NothingDue />;
  const { puzzles } = set;
  const title = theme ? THEME_LABELS[theme] : TITLES[mode];
  if (index >= puzzles.length) return <Rest title={title} mode={mode} tries={tries} from={set.rating} again={again} />;

  const puzzle = puzzles[index];
  const record = (solved: boolean, clean: boolean, move: string) => {
    if (tries.length === index) setTries([...tries, clean]);
    const bonus = solved && mode === "daily" && !isDailyPuzzleDone() ? DAILY_PUZZLE_BONUS : 0;
    if (bonus) {
      markDailyPuzzleDone();
      void addCoins(bonus);
    }
    void recordPuzzle(puzzle, { solved, clean, move }).then((r) => { if (solved) setResult({ ...r, bonus }); });
  };
  const next = () => {
    if (tries.length === index) setTries([...tries, null]);
    setIndex(index + 1);
    setResult(null);
    setNoSkip(false);
  };
  const skips = consumables["consumable-skip"] ?? 0;
  const skip = async () => ((await consumeItem("consumable-skip")) ? next() : setNoSkip(true));
  const coins = result ? result.coins + result.bonus : 0;
  const change = result ? result.ratingAfter - result.ratingBefore : 0;
  return (
    <>
      <TaskStage
        key={index}
        task={question(puzzle, Boolean(theme))}
        art={ART}
        who="gallop"
        solved="Solved"
        bar={
          <StageBar exit="/puzzles" exitLabel="Leave the puzzles" right={<Count icon="trophy" what={`Strength ${puzzleRating}`} className="gap-1 pr-2">{puzzleRating}</Count>}>
            <h1>{title}</h1>
            {puzzles.length > 1 ? <Lamps label={`Puzzle ${index + 1} of ${puzzles.length}`} states={puzzles.map((_, i) => (i < tries.length ? lamp(tries[i]) : i === index ? "now" : "next"))} /> : null}
          </StageBar>
        }
        gains={result ? (
          <span className="flex flex-wrap items-center gap-x-3">
            {result.xpAwarded ? <span>+{result.xpAwarded} XP</span> : null}
            {change ? <span>rating {signed(change)}</span> : null}
            {coins ? <Count icon="coin" what={`+${coins} coins`}>+{coins}</Count> : null}
          </span>
        ) : null}
        action={mode === "daily" ? <><LinkButton tone="gold" href="/puzzles?climb=1">Climb on</LinkButton><LinkButton small href="/puzzles">All puzzles</LinkButton></> : <Button tone="gold" onClick={next}>{index + 1 < puzzles.length ? "Next puzzle" : "How did it go?"}</Button>}
        caption={<Caption>{noSkip ? "No skips left. Any move will do: help comes after two misses." : `Difficulty ${puzzle.rating}`}</Caption>}
        hints={consumables["consumable-hint"] ?? 0}
        onHint={() => void consumeItem("consumable-hint")}
        foot={puzzles.length > 1 ? <Button small onClick={skip}>Skip<span className="text-soft">{skips} left</span></Button> : null}
        onMiss={(move) => record(false, false, move)}
        onDone={(clean, move) => record(true, clean, move)}
      />
      {result && mode === "daily" ? <Moments /> : null}
    </>
  );
}

function NothingDue() {
  const next = useNextDue();
  return (
    <Notice who="gallop" mood="happy" title="Nothing waiting" action={<><LinkButton tone="gold" href="/puzzles?climb=1">Climb</LinkButton><LinkButton href="/puzzles">All puzzles</LinkButton></>}>
      {next ? `The next one comes back ${next}.` : "What you miss comes back here the next day."}
    </Notice>
  );
}

/** The end of a set: what it brought, and a free choice to go on or stop. */
function Rest({ title, mode, tries, from, again }: { title: string; mode: PuzzleMode; tries: (boolean | null)[]; from: number; again: () => void }) {
  const { puzzleRating, cards, attemptedPuzzleIds, solvedPuzzleIds, daily } = useProfileStore();
  const hero = useHero();
  const right = tries.filter(Boolean).length;
  const well = right * 2 >= tries.length;
  const more = mode !== "review" || dueIds(cards, attemptedPuzzleIds, solvedPuzzleIds).length > 0;
  useEffect(() => { if (well) fx.win(); }, [well]);
  return (
    <Talk
      bar={<StageBar exit="/puzzles" exitLabel="Leave the puzzles"><h1>{title}</h1></StageBar>}
      art={ART}
      figures={<><Character who="gallop" mood="happy" /><Hero {...hero} mood={well ? "happy" : "think"} className={well ? "cheer" : ""} />{well ? <Burst /> : null}</>}
    >
      <section id={SAYS} tabIndex={-1} className="box p-4 text-center">
        <h2 className="text-l">{right} of {tries.length} at first sight</h2>
        <Lamps label={`${right} right, ${tries.length - right} not`} states={tries.map(lamp)} />
        <p className="mt-2 text-soft">{tries.includes(false) ? "What you missed comes back tomorrow, in Your mistakes." : right < tries.length ? "What you left out can come up again in another set." : mode === "review" ? "Not one miss. Next time they wait longer before they come back." : "Not one miss. The next ones are harder."}</p>
        {daily?.paid?.puzzle === PAID_A_DAY.puzzle ? <p className="mt-1 text-soft">Today&apos;s puzzles have paid all their coins. XP and strength go on.</p> : null}
      </section>
      <Standing change={puzzleRating - from} />
      <div className="evenly gap-2">
        <LinkButton href="/puzzles">Stop here</LinkButton>
        {more ? <Button onClick={again}>Ten more</Button> : <LinkButton href="/puzzles?climb=1">Climb</LinkButton>}
      </div>
      <Moments />
    </Talk>
  );
}
