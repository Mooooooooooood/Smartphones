"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { cheer } from "@/content/guides";
import { whyRight } from "@/domain/puzzles/explain";
import { answer, begin, way, type Task, type Verdict } from "@/domain/training/task";
import { fx } from "@/lib/feedback";
import { Icon, Sign } from "./art";
import Board, { type Mark } from "./Board";
import { Button } from "./controls";
import Stage, { Caption, Note, readFromTop } from "./Stage";

const REPLY = 650; // before the opponent moves: time to see what the player did

/**
 * Plays one task: the question, the answers, and why one was wrong. A move that loses something stays on the board
 * until the opponent has shown it. After the second miss the right man or square lights up, after the third the whole
 * way, so nobody is stuck. A new task needs a new key.
 */
export default function TaskStage({ task, bar, art, who, solved = "Right", gains, action, caption, foot, hints, onHint, onMiss, onDone }: {
  task: Task;
  bar: ReactNode;
  art: string;
  who: string;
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
  onHint?: () => void;
  /** The first wrong answer. */
  onMiss?: (said: string) => void;
  /** `clean`: at the first try and without a hint. */
  onDone?: (clean: boolean, said: string) => void;
}) {
  const [stand, setStand] = useState(() => begin(task));
  const [last, setLast] = useState<{ said: string; verdict: Verdict; replied: boolean } | null>(null);
  const [misses, setMisses] = useState<string[]>([]); // since the last right move
  const [asked, setAsked] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [clean, setClean] = useState(true);

  const verdict = last?.verdict;
  const done = Boolean(verdict?.done);
  // "reply": the opponent is about to move. "shown": a mistake and its price are on the board.
  const phase = done ? "done" : !verdict?.then ? "open" : last!.replied ? "shown" : "reply";
  useEffect(() => {
    if (phase === "open" || phase === "done") return;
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
    setEmpty(false);
    setLast({ said, verdict: v, replied: false });
    if (!v.right) {
      if (clean) onMiss?.(said);
      setClean(false);
      setMisses([...misses, said]);
      if (!v.then) fx.wrong();
      return Boolean(v.then);
    }
    setMisses([]);
    setAsked(false);
    if (v.done) {
      setTimeout(fx.correct, task.kind === "move" ? 260 : 0);
      onDone?.(clean, said);
    } else if (!v.then) setStand(v.stand);
    return true;
  }
  function help() {
    if (hints === 0) return setEmpty(true);
    onHint?.();
    setAsked(true);
    setClean(false);
    setLast(null);
  }

  const view = phase === "open" ? stand : phase === "shown" ? verdict!.then! : verdict!.stand;
  const level = misses.length + (asked ? 1 : -1);
  const lit = phase === "open" && level > 0 ? way(task, stand).slice(0, level) : [];
  const marks: Record<string, Mark> = {};
  for (const s of task.show ?? []) marks[s] = "show";
  for (const s of view.found) marks[s] = "good";
  if (last && task.kind !== "pick" && phase !== "shown") marks[last.said.slice(-2)] = verdict!.right ? "good" : "bad";
  lit.forEach((s, i) => { marks[s] = task.kind === "move" && !i ? "hint" : "ring"; });

  const why = useMemo(() => (!done ? "" : task.why ?? (task.kind === "move" ? whyRight({ fen: task.fen, line: [...task.line.slice(0, task.line.length - stand.rest.length), last!.said] }) : "")), [done, task, stand, last]);
  const underWay = task.kind === "move" && stand.fen !== task.fen;
  const missed = !verdict?.right && verdict?.why;
  const nudge = !lit.length ? "Not that one" : task.kind === "tap" ? "Tap the ring" : lit.length > 1 ? "Go to the ring" : "Try the lit piece";
  return (
    <Stage
      bar={bar}
      art={art}
      who={who}
      mood={done ? "happy" : missed ? "think" : "idle"}
      line={done ? cheer(who, task.fen) : underWay ? "Right so far. What now?" : task.ask}
      board={
        <Board
          fen={view.fen}
          last={view.last ? { from: view.last.slice(0, 2), to: view.last.slice(2, 4) } : null}
          flipped={task.black}
          marks={marks}
          label={task.ask}
          canMove={phase === "open" ? (task.fen.split(" ")[1] as "w" | "b") : null}
          onMove={task.kind === "move" ? (from, to, promotion) => submit(from + to + (promotion ?? "")) : undefined}
          onTap={task.kind === "tap" ? submit : undefined}
        />
      }
    >
      {done ? <Note tone="good" title={task.kind === "pick" ? task.choices[Number(last!.said)].say : solved} gains={gains} action={action}>{why}</Note>
        : phase === "shown" ? <Note tone="bad" title="Not that one" action={<Button tone="gold" onClick={() => { setLast(null); readFromTop(); }}>Take it back</Button>}>{verdict!.why}</Note>
        : (
          <>
            {empty ? <Note tone="hint" title="No hints left">Try a move. After two misses the right piece lights up by itself.</Note>
              : phase === "open" && missed ? <Note tone="bad" title={nudge}>{verdict!.why}</Note>
              : lit.length ? <Note tone="hint" title="Hint">{task.hint ?? (task.kind === "tap" ? "The ring shows the way." : lit.length > 1 ? "The lit piece goes to the ring." : "The lit piece makes the move.")}</Note>
              : task.kind === "tap" && task.all && stand.found.length ? <Caption>{stand.found.length} of {task.squares.length} found</Caption>
              : caption ?? (task.kind === "pick" ? null : <Caption>{task.kind === "move" ? "Tap a piece, then the square it should go to." : "Tap the board to answer."}</Caption>)}
            {task.kind === "pick" ? <Choices choices={task.choices.map((c) => c.say)} wrong={misses} onPick={submit} /> : null}
            {task.kind === "pick" && !foot ? null : (
              <div className="evenly gap-2">
                {task.kind === "pick" ? null : <Button small aria-disabled={asked || phase !== "open"} onClick={() => !asked && phase === "open" && help()}><Icon name="bulb" size={12} />Hint{hints === undefined ? null : <span className="text-soft">{hints} left</span>}</Button>}
                {foot}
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
