"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { nameOf } from "@/content/guides";
import { Character, scenery, Sign, type Mood } from "./art";

/** The first thing to read on a page; a new step puts the reading position here. */
export const SAYS = "says";
export const readFromTop = () => document.getElementById(SAYS)?.focus({ preventScroll: true });

/** Not every new screen is a new address, so the browser doesn't always start it at the top, and a screen reader isn't told. */
const useTop = () => useEffect(() => { scrollTo(0, 0); readFromTop(); }, []);

/**
 * Every screen with a board: bar, someone who speaks, the board, and below it what the player can do, all in one landscape.
 * The board stays in one place on all of them. On a wide screen everything else moves to its right.
 */
export default function Stage({ bar, art, who, mood = "idle", line, aside, board, children }: { bar: ReactNode; art: string; who: string; mood?: Mood; line: string; /** Said in passing: not read out over the moves. */ aside?: boolean; board: ReactNode; children?: ReactNode }) {
  useTop();
  return (
    <div className="stage">
      {bar}
      <i {...scenery(art, "stage-view")} aria-hidden><i className="a-nightfall nightfall" /></i>
      <div className="stage-band">
        <span className="stage-who"><Character who={who} mood={mood} /></span>
        <p id={SAYS} tabIndex={-1} aria-live={aside ? undefined : "polite"} className={`box box-paper bubble ${line.length > 62 ? "bubble-long" : ""}`}>{line}</p>
      </div>
      <div className="stage-board">{board}</div>
      <div className="stage-foot">{children}</div>
    </div>
  );
}

/** The same without a board: somebody stands in their landscape and speaks. */
export function Talk({ bar, art, figures, children }: { bar: ReactNode; art: string; figures: ReactNode; children: ReactNode }) {
  useTop();
  return (
    <div className="talk">
      {bar}
      <div className="talk-figures"><i {...scenery(art)} aria-hidden><i className="a-nightfall nightfall" /></i><div>{figures}</div></div>
      <div className="talk-foot">{children}</div>
    </div>
  );
}
export function Speech({ who, title, children }: { who?: string; title?: string; children: ReactNode }) {
  return (
    <section id={SAYS} tabIndex={-1} className="speech box box-paper">
      {who ? <span className="box box-raised">{nameOf(who)}</span> : null}
      {title ? <h2 className="mb-1 text-m">{title}</h2> : null}
      {children}
    </section>
  );
}

/** How things stand, on a small sign below the board. */
export const Caption = ({ className = "", children }: { className?: string; children: ReactNode }) => <div className={`box caption ${className}`}>{children}</div>;

const TONES = { good: ["box-good", "text-good", "check"], bad: ["box-bad", "text-bad", "close"], hint: ["box-gold", "text-gold", "bulb"], over: ["", "", "flag"] } as const;
/** What came of the player's last move, below the board. Scrolls into view when it is new. `gains`: what it brought, beside the title. Without a title the sign stands before the words. With an `action` the board is done, so the reading goes on here and not 64 squares away. */
export function Note({ tone, title, gains, children, action }: { tone: keyof typeof TONES; title?: string; gains?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const [frame, text, sign] = TONES[tone];
  const ref = useRef<HTMLElement>(null);
  // To the end of the page, but not past the first line. `scrollIntoView` leaves the button behind Safari's own bar on an iPhone: WebKit takes that strip for visible.
  useEffect(() => { scrollTo(0, scrollY + ref.current!.getBoundingClientRect().top); });
  const leads = Boolean(action);
  useEffect(() => { if (leads) ref.current!.focus({ preventScroll: true }); }, [leads]);
  return (
    <section ref={ref} tabIndex={-1} className={`note box ${frame}`} role="status">
      {title ? <div className="flex flex-wrap items-center gap-x-4"><h2 className={`flex items-center gap-2 text-m ${text}`}><Sign name={sign} />{title}</h2>{gains}</div> : null}
      {children ? <div className={title ? "mt-1 text-s" : "flex gap-2 text-s"}>{title ? null : <Sign name={sign} className={text} />}<div>{children}</div></div> : null}
      {action ? <div className="evenly">{action}</div> : null}
    </section>
  );
}

/** Small lamps for the steps of a lesson, a trial or a set. */
export function Lamps({ states, label }: { states: ("good" | "bad" | "now" | "next")[]; label: string }) {
  return <span role="img" aria-label={label} className="lamps">{states.map((s, i) => <i key={i} data-is={s} />)}</span>;
}
