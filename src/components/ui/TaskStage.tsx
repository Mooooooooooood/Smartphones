"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { cheer } from "@/content/guides";
import { boardOf } from "@/domain/chess/men";
import { whyMate, whyRight } from "@/domain/puzzles/explain";
import { answer, begin, rightAnswer, underWay, way, type Task, type Verdict } from "@/domain/training/task";
import { fx } from "@/lib/feedback";
import { Icon, Sign } from "./art";
import Board, { type Mark } from "./Board";
import { Button } from "./controls";
import Stage, { Caption, Note, readFromTop } from "./Stage";

const REPLY = 650; // before the opponent moves: time to see what the player did

/**
 * Plays one task: the question, the answers, and why one was wrong. A move that loses something stays on the board
 * until the opponent has shown it. After the second miss the right man or square lights up, after the third the whole
 * way, so nobody is stuck. In a trial there is one try and no help. A new task needs a new key.
 */
export default function TaskStage({ task, bar, art, who, trial, solved = "Right", gains, action, caption, foot, hints, skips, onHint, onSkip, onMiss, onDone }: {
  task: Task;
  bar: ReactNode;
  art: string;
  who: string;
  /** One try, no help: after a miss the right answer is told, and `action` leads on. */
  trial?: boolean;
  /** The word above the explanation, what the answer brought, and where to go from here. */
  solved?: string;
  gains?: ReactNode;
  action: ReactNode;
  /** Below the board while nothing has happened. */
  caption?: ReactNode;
  /** Beside the hint. */
  foot?: ReactNode;
  /** How many hints the player still has; left out where they are free. */
  hints?: number;
  skips?: number;
  onSkip?: () => void;
  onHint?: () => void;
  /** The first wrong answer. */
  onMiss?: (said: string) => void;
  /** `clean`: at the first try and without a hint. A whole ending forgives a slip that the player puts right alone. */
  onDone?: (clean: boolean, said: string) => void;
}) {
  const [stand, setStand] = useState(() => begin(task));
  const [last, setLast] = useState<{ said: string; verdict: Verdict; replied: boolean } | null>(null);
  const [misses, setMisses] = useState<string[]>([]); // since the last right move
  const [asked, setAsked] = useState(false);
  const [empty, setEmpty] = useState<"hints" | "skips" | null>(null);
  const [clean, setClean] = useState(true);

  const moves = task.kind !== "tap" && task.kind !== "pick";
  const verdict = last?.verdict;
  const done = Boolean(verdict?.done);
  const missed = verdict && !verdict.right;
  // "reply": the opponent is about to move. "shown": a mistake and its price are on the board, or a trial's one try is gone.
  const phase = done ? "done" : verdict?.then && !last!.replied ? "reply" : missed && (trial || verdict.then) ? "shown" : "open";
  useEffect(() => {
    if (phase === "open" || phase === "done" || !last!.verdict.then) return;
    const t = setTimeout(() => {
      if (phase === "shown") fx.wrong();
      else if (last!.verdict.right) { setStand(last!.verdict.then!); setLast(null); }
      else setLast({ ...last!, replied: true });
    }, phase === "shown" ? 260 : REPLY);
    return () => clearTimeout(t);
  }, [phase, last]);

  function submit(said: string) {
    if (phase !== "open") return false;
    const v = answer(task, stand, said);
    if (v.right && !v.done && v.stand === stand) return true; // the same square again
    setEmpty(null);
    setLast({ said, verdict: v, replied: false });
    if (!v.right) {
      if (clean) onMiss?.(said);
      if (task.kind !== "win" || task.only || misses.length) setClean(false);
      setMisses([...misses, said]);
      if (!v.then) fx.wrong();
      return Boolean(v.then);
    }
    setMisses([]);
    setAsked(false);
    if (v.done) {
      setTimeout(fx.correct, moves ? 260 : 0);
      onDone?.(clean, said);
    } else if (!v.then) {
      setStand(v.stand);
      if (task.kind === "trail" && v.stand.found.length > stand.found.length) setTimeout(fx.coin, 170);
    }
    return true;
  }
  function help() {
    if (hints === 0) return setEmpty("hints");
    onHint?.();
    setEmpty(null);
    setAsked(true);
    setClean(false);
    setLast(null);
  }

  const priced = phase === "shown" && verdict!.then;
  const view = priced || (phase === "open" || phase === "shown" ? stand : verdict!.stand);
  const level = misses.length + (asked ? 1 : -1);
  const lit = phase === "open" && level > 0 ? way(task, stand).slice(0, level) : phase === "shown" && !priced ? way(task, stand) : [];
  const marks: Record<string, Mark> = {};
  for (const s of task.show ?? []) marks[s] = "show";
  for (const s of view.found) marks[s] = "good";
  if (last && task.kind !== "pick" && !priced) marks[moves ? last.said.slice(2, 4) : last.said] = verdict!.right ? "good" : "bad";
  lit.forEach((s, i) => { marks[s] = moves && !i ? "hint" : "ring"; });

  const why = useMemo(() => (!done ? "" : task.why ?? (task.kind === "move" ? whyRight({ fen: task.fen, line: [...task.line.slice(0, task.line.length - stand.rest.length), last!.said] }) : task.kind === "win" ? whyMate(boardOf(last!.verdict.stand.fen)) : "")), [done, task, stand, last]);
  const nudge = !lit.length ? "Not that one" : task.kind === "tap" ? "Tap the ring" : lit.length > 1 ? "Go to the ring" : "Try the lit piece";
  return (
    <Stage
      bar={bar}
      art={art}
      who={who}
      mood={done ? "happy" : missed ? "think" : "idle"}
      line={done ? cheer(who, task.fen) : stand.fen !== task.fen ? underWay(task, stand) : task.ask}
      board={
        <Board
          fen={view.fen}
          last={view.last ? { from: view.last.slice(0, 2), to: view.last.slice(2, 4) } : null}
          flipped={task.black}
          marks={marks}
          stars={task.kind === "trail" ? task.stars.filter((s) => !view.found.includes(s)) : undefined}
          label={task.ask}
          canMove={phase === "open" ? (task.fen.split(" ")[1] as "w" | "b") : null}
          onMove={moves ? (from, to, promotion) => submit(from + to + (promotion ?? "")) : undefined}
          onTap={task.kind === "tap" ? submit : undefined}
        />
      }
    >
      {done ? <Note tone="good" title={task.kind === "pick" ? task.choices[Number(last!.said)].say : solved} gains={gains} action={action}>{why}</Note>
        : phase === "shown" ? (
          <Note tone="bad" title={trial ? "Not this time" : "Not that one"} action={trial ? action : <Button tone="gold" onClick={() => { setLast(null); readFromTop(); }}>Take it back</Button>}>
            {verdict!.why}{trial ? <> Right was: {rightAnswer(task, stand)}.</> : null}
          </Note>
        )
        : (
          <>
            {/* First, so that no answer moves when something is said about one. */}
            {task.kind === "pick" ? <Choices choices={task.choices.map((c) => c.say)} wrong={misses} onPick={submit} /> : null}
            {empty ? <Note tone="hint" title={`No ${empty} left`}>Try a move. After two misses the right piece lights up by itself.</Note>
              : phase === "open" && missed ? <Note tone="bad" title={task.kind === "pick" ? undefined : nudge}>{verdict.why}</Note>
              : lit.length ? <Note tone="hint" title="Hint">{task.hint ?? (task.kind === "tap" ? "The ring shows the way." : lit.length > 1 ? "The lit piece goes to the ring." : "The lit piece makes the move.")}</Note>
              : task.kind === "tap" && task.all && stand.found.length ? <Caption>{stand.found.length} of {task.squares.length} found</Caption>
              : caption ?? (task.kind === "pick" ? null : <Caption>{moves ? "Tap a piece, then the square it should go to." : "Tap the board to answer."}</Caption>)}
            {task.kind === "pick" ? (missed ? null : <div className="flex">{foot}</div>) : trial && !foot ? null : (
              <div className="evenly gap-2">
                {foot}
                {onSkip ? <Button small onClick={() => (skips ? onSkip() : setEmpty("skips"))}>Skip<span className="text-soft">{skips} left</span></Button> : null}
                {trial ? null : <Button small aria-disabled={asked || phase !== "open"} onClick={() => !asked && phase === "open" && help()}><Icon name="bulb" size={12} />Hint{hints === undefined ? null : <span className="text-soft">{hints} left</span>}</Button>}
              </div>
            )}
          </>
        )}
    </Stage>
  );
}

/** Answers to choose from, two in a row when they are short. What was wrong stays crossed out. */
function Choices({ choices, wrong, onPick }: { choices: string[]; wrong: string[]; onPick: (i: string) => void }) {
  return (
    <div className={`grid gap-1 ${choices.every((c) => c.length < 16) ? "grid-cols-2 big:grid-cols-1" : ""}`}>
      {choices.map((c, i) => {
        const no = wrong.includes(String(i));
        return (
          <Button key={c} small className={`!justify-start !text-left ${no ? "box-bad" : ""}`} disabled={no} onClick={() => onPick(String(i))}>
            <span className="grid w-[calc(12*var(--px))] shrink-0 place-items-center text-soft">{no ? <Sign name="close" className="text-bad" label="Wrong" /> : "ABCDE"[i]}</span>
            <span className="flex-1">{c}</span>
          </Button>
        );
      })}
    </div>
  );
}
