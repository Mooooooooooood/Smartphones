"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Color, PieceSymbol, Square } from "chess.js";
import atlas from "@/art/atlas.json";
import { boardOf, follow, PIECE_NAMES, place, say, SIDE_NAMES, type Step } from "@/domain/chess/men";
import { useBoardSkinId } from "@/lib/boardSkin";
import { barred } from "@/domain/puzzles/explain";
import { usePieceSet } from "@/lib/pieceSet";
import { fx } from "@/lib/feedback";
import { Icon, PieceSprite, Sign, Sprite } from "./art";
import { Sheet } from "./controls";

export type Mark = "from" | "to" | "selected" | "target" | "capture" | "check" | "hint" | "ring" | "show" | "good" | "bad";

/** What a marked square is filled with, on light and on dark squares. The shapes come from the marks sheet. */
export const MARK_FILL: Partial<Record<Mark, [string, string]>> = {
  from: ["#f1cb6c", "#be943c"], to: ["#f1cb6c", "#be943c"], selected: ["#7fbdf8", "#3f7ad6"], check: ["#ff9a94", "#d44c5e"],
  hint: ["#c4b2fa", "#8468d2"], ring: ["#c4b2fa", "#8468d2"], show: ["#c4b2fa", "#8468d2"], good: ["#a5e69a", "#4fa869"], bad: ["#ffab98", "#cf5f4c"],
};
const SAID: Partial<Record<Mark, string>> = { selected: "selected", target: "possible move", capture: "possible capture", check: "in check", hint: "hint: move this", ring: "hint: move here", show: "marked", good: "right", bad: "wrong" };

const FILES = "abcdefgh";
const DRAG = 10; // a finger drifts by less than this while it taps
const HOLD = 420; // how long a refused move stays on its square

export interface BoardProps {
  fen: string;
  flipped?: boolean;
  last?: { from: string; to: string } | null;
  marks?: Record<string, Mark>;
  /** Squares with a star to collect. */
  stars?: string[];
  /** Whose men can be moved; nobody's when left out. With an `onMove` or `onTap` the squares stay buttons all the same, so that keyboard and VoiceOver don't lose their place. */
  canMove?: Color | "both" | null;
  /** False sends the piece back. */
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  /** For tasks about squares: every tap is an answer. */
  onTap?: (square: Square) => void;
  label: string;
}

export default function Board({ fen, flipped = false, last, marks = {}, stars = [], canMove = null, onMove, onTap, label }: BoardProps) {
  const skin = useBoardSkinId();
  const set = usePieceSet();
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; sq: Square; x: number; y: number; fresh: boolean; dragging: boolean; over: Square | null } | null>(null);

  const [seen, setSeen] = useState<Step & { fen: string; n: number }>(() => ({ men: place(fen), moved: [], taken: null, fen, n: 0 }));
  const [selected, setSelected] = useState<Square | null>(null);
  const [over, setOver] = useState<Square | null>(null);
  const [tried, setTried] = useState<{ from: Square; to: Square } | null>(null);
  const [crowning, setCrowning] = useState<{ from: Square; to: Square } | null>(null);
  const [cursor, setCursor] = useState<Square>("e2");
  const [no, setNo] = useState<{ text: string; by?: Square; to: Square; marks: string } | null>(null);
  if (seen.fen !== fen) {
    setSeen({ ...follow(seen.men, fen), fen, n: seen.n + 1 });
    setSelected(null);
    setCrowning(null);
    setNo(null);
  }

  const game = useMemo(() => boardOf(fen), [fen]);
  const { check, mate } = useMemo(() => {
    const king = game.findPiece({ type: "k", color: game.turn() })[0];
    const inCheck = Boolean(king) && game.inCheck();
    return { check: inCheck ? king : null, mate: inCheck && game.isCheckmate() };
  }, [game]);
  const targets = useMemo(() => (selected ? game.moves({ square: selected, verbose: true }).map((m) => m.to) : []), [game, selected]);
  const manAt = (sq: Square) => seen.men.find((m) => m.at === sq);
  const interactive = Boolean(onTap || onMove);
  const movable = (sq: Square) => {
    const man = manAt(sq);
    return Boolean(!onTap && !tried && canMove && onMove && man && man.side === game.turn() && (canMove === "both" || canMove === man.side));
  };

  // One sound, one buzz and one jolt for each move, when the piece lands.
  useEffect(() => {
    if (!seen.n || !seen.moved.length || seen.moved.length > 2) return;
    const crowned = seen.moved[0].was.kind !== seen.moved[0].now.kind;
    const t = setTimeout(() => {
      (mate ? fx.mate : check ? fx.check : seen.taken ? fx.capture : crowned ? fx.crown : fx.move)();
      if ((mate || seen.taken) && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.current?.animate([{ translate: "0 4px" }, { translate: "0 -2px" }, { translate: "0 0" }], { duration: 130, easing: "steps(3)" });
    }, 170);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move; the rest belongs to the same position
  }, [seen.n]);


  function putDown() {
    setSelected(null);
    setCrowning(null);
    setNo(null);
  }
  /** The piece moves like that, but the rules forbid it here: say why. */
  function refuse(from: Square, to: Square) {
    const why = barred(game, from, to);
    setNo(why && { ...why, to, marks: Object.keys(marks).join() });
    if (why) fx.tap();
    return Boolean(why);
  }
  function go(from: Square, to: Square, promotion?: PieceSymbol) {
    if (!promotion && manAt(from)?.kind === "p" && /[18]$/.test(to)) return setCrowning({ from, to });
    putDown();
    if (onMove!(from, to, promotion)) return;
    setTried({ from, to });
    setTimeout(() => setTried(null), HOLD);
  }
  function click(sq: Square) {
    const fresh = press.current?.sq === sq && press.current.fresh;
    press.current = null;
    setCursor(sq);
    if (onTap) return onTap(sq);
    if (fresh) return; // the finger going down has already picked it up
    if (selected && targets.includes(sq)) return go(selected, sq);
    if (selected && !movable(sq) && refuse(selected, sq)) return;
    setNo(null);
    setSelected(movable(sq) && sq !== selected ? sq : null);
  }

  const col = (sq: string) => (flipped ? 7 - FILES.indexOf(sq[0]) : FILES.indexOf(sq[0]));
  const row = (sq: string) => (flipped ? Number(sq[1]) - 1 : 8 - Number(sq[1]));
  const name = (c: number, r: number) => (FILES[flipped ? 7 - c : c] + (flipped ? r + 1 : 8 - r)) as Square;
  const under = (e: PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    const [c, r] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height].map((v) => Math.floor(v * 8));
    return c >= 0 && c < 8 && r >= 0 && r < 8 ? name(c, r) : null;
  };

  function down(e: PointerEvent) {
    press.current = null;
    const sq = (e.target as Element).closest<HTMLElement>("[data-square]")?.dataset.square as Square | undefined;
    if (!sq || e.button || !e.isPrimary || !movable(sq)) return;
    press.current = { id: e.pointerId, sq, x: e.clientX, y: e.clientY, fresh: selected !== sq, dragging: false, over: null };
    setNo(null);
    setSelected(sq);
  }
  function drag(e: PointerEvent) {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (!p.dragging) {
      if (Math.hypot(dx, dy) < DRAG) return;
      p.dragging = true;
      root.current!.setPointerCapture(p.id);
    }
    const man = root.current!.querySelector<HTMLElement>(`[data-at="${p.sq}"]`);
    if (!man) return;
    man.dataset.held = "";
    man.style.translate = `${dx}px ${dy - (e.pointerType === "mouse" ? 0 : 28)}px`; // above the fingertip
    const now = under(e);
    if (now !== p.over) setOver((p.over = now));
  }
  function up(e: PointerEvent, cancelled = false) {
    const p = press.current;
    if (!p || p.id !== e.pointerId || !p.dragging) return; // a tap: the click that follows decides
    press.current = null;
    setOver(null);
    setSelected(null);
    const man = root.current!.querySelector<HTMLElement>(`[data-at="${p.sq}"]`);
    const to = cancelled ? null : under(e);
    if (man) {
      delete man.dataset.held;
      man.style.translate = "";
      man.dataset.dropped = "";
      setTimeout(() => delete man.dataset.dropped, 200);
    }
    if (to && targets.includes(to)) go(p.sq, to);
    else if (to) refuse(p.sq, to);
  }
  function keys(e: KeyboardEvent) {
    if (e.key === "Escape" && (selected || no)) {
      putDown();
      e.stopPropagation();
    }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const sq = name(Math.min(7, Math.max(0, col(cursor) + step[0])), Math.min(7, Math.max(0, row(cursor) + step[1])));
    setCursor(sq);
    root.current!.querySelector<HTMLElement>(`[data-square="${sq}"]`)?.focus();
  }

  // Help that lights other squares takes the sign's place.
  const why = no && canMove && no.marks === Object.keys(marks).join() ? no : null;
  const markOf = (sq: Square): Mark | null =>
    marks[sq] === "good" || marks[sq] === "bad" ? marks[sq] : sq === check ? "check" : sq === selected ? "selected" : sq === why?.by ? "show" : targets.includes(sq) ? (manAt(sq) ? "capture" : "target") : (marks[sq] ?? (sq === last?.from ? "from" : sq === last?.to ? "to" : null));

  const { taken } = seen;
  const spot = (sq: string): CSSProperties => ({ "--c": col(sq), "--r": row(sq) }) as CSSProperties;
  const moving = tried ?? crowning;
  // The sign lies on the two rows nearest to the square that show neither it, nor the attacker, nor the king.
  const about = why ? [why.to, why.by, game.findPiece({ type: "k", color: game.turn() })[0]].flatMap((sq) => (sq ? [row(sq)] : [])) : [];
  const at = [0, 1, 2, 3, 4, 5, 6].filter((r) => !about.includes(r) && !about.includes(r + 1)).sort((a, b) => Math.abs(a + 0.5 - about[0]) - Math.abs(b + 0.5 - about[0]))[0] ?? 0;
  const Tag = interactive ? "button" : "span";
  return (
    <div className="mx-auto w-(--board)">
      {interactive ? <p className="sr-only">{men(seen.men)}</p> : null}
      <div
        ref={root}
        className="board"
        data-mate={mate || undefined}
        {...(interactive ? { role: "group", "aria-label": label } : { role: "img", "aria-label": `${label} ${men(seen.men)}` })}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={(e) => up(e, true)}
        onKeyDown={keys}
      >
        {Array.from({ length: 64 }, (_, i) => {
          const [c, r] = [i % 8, i >> 3];
          const sq = name(c, r);
          const dark = (c + r) % 2;
          const mark = markOf(sq);
          const man = manAt(sq);
          return (
            <Tag
              key={i}
              data-square={sq}
              data-mark={mark ?? undefined}
              data-grab={movable(sq) || undefined}
              className={`sq a-board-${skin}`}
              style={{ "--x": dark * 4 + (((r * 3 + c * 5) >> 1) % 4) } as CSSProperties}
              {...(interactive ? { type: "button", tabIndex: sq === cursor ? 0 : -1, "aria-label": [sq, man ? `${SIDE_NAMES[man.side].toLowerCase()} ${PIECE_NAMES[man.kind]}` : "empty", stars.includes(sq) && "star", mark && SAID[mark]].filter(Boolean).join(", "), onClick: () => click(sq) } : {})}
            >
              {mark ? (
                <i className="mark" style={{ background: MARK_FILL[mark]?.[dark] }}>
                  {atlas.marks.includes(mark) ? <Sprite sheet="marks" x={atlas.marks.indexOf(mark) * 24} w={24} h={24} /> : null}
                </i>
              ) : null}
            </Tag>
          );
        })}
        {mate ? <i className="shade" /> : null}
        {Array.from({ length: 8 }, (_, r) => {
          const mark = markOf(name(0, r));
          const fill = mark ? (MARK_FILL[mark]?.[r % 2] ?? (mark === "capture" ? "#ff8a72" : undefined)) : undefined;
          const [ground, ink] = fill ? [fill, "#0a0720"] : (atlas.boards as Record<string, string[][]>)[skin][r % 2];
          return <b key={`rank-${r}`} className="rank" aria-hidden style={{ "--r": r, "--ground": ground, "--ink": ink } as CSSProperties}>{name(0, r)[1]}</b>;
        })}
        {over ? <i className="over" style={spot(over)} /> : null}
        {stars.map((sq) => <i key={`star-${sq}`} className="goal" style={spot(sq)}><Icon name="star" size={16} /></i>)}
        {taken ? (
          <span key={`taken-${seen.n}`} className="man taken" style={{ ...spot(taken.at), zIndex: row(taken.at) * 2 + 1 }}>
            <PieceSprite set={set} kind={taken.kind} side={taken.side} />
          </span>
        ) : null}
        {seen.men.map((m) => {
          const sq = moving?.from === m.at ? moving.to : m.at;
          const falls = mate && m.at === check;
          const room = (step: number) => col(m.at) + step >= 0 && col(m.at) + step < 8 && !seen.men.some((o) => row(o.at) === row(m.at) && col(o.at) === col(m.at) + step);
          const left = col(m.at) === 7 || (room(-1) && !room(1)); // towards a free square, if there is one
          return (
            <span key={m.id} className="man" data-at={m.at} data-piece={m.side + m.kind.toUpperCase()} data-lifted={m.at === selected || undefined} data-startled={(m.at === check && !mate) || undefined} style={{ ...spot(sq), zIndex: falls ? 40 : row(sq) * 2 + 2 }}>
              <span key={m.moves} className={m.moves ? (m.kind === "n" ? "hop hop-high" : "hop") : undefined}>
                <PieceSprite set={set} kind={m.kind} side={m.side} className={falls ? "stood" : ""} />
                {falls ? <span className={`fall ${left ? "fall-left" : ""}`}><Sprite sheet={`pieces-${set}`} x={96} y={m.side === "w" ? 128 : 164} w={48} h={36} /></span> : null}
              </span>
            </span>
          );
        })}
        {taken ? (
          <span key={`shards-${seen.n}`} className="shards" style={spot(taken.at)} aria-hidden>
            {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--dx": Math.round(Math.cos(i * 2.4) * (18 + (i % 3) * 7)), "--dy": Math.round(Math.sin(i * 2.4) * (14 + (i % 3) * 6) - 10), background: (atlas.sets as Record<string, Record<Color, string[]>>)[set][taken.side][i % 3] } as CSSProperties} />)}
          </span>
        ) : null}
        {check ? <i key={`ring-${seen.n}`} className="ripple" style={spot(check)} /> : null}
        {Object.entries(marks).map(([sq, m]) => (m === "good" || m === "bad" ? <i key={sq + m} className="badge" style={spot(sq)}><Sprite sheet="marks" x={m === "good" ? 0 : 13} y={24} w={13} h={13} /></i> : null))}
        <div role="status" className="barred" style={at < 4 ? { top: `calc(${at} * var(--sq))` } : { bottom: `calc(${6 - at} * var(--sq))` }}>
          {why ? <p className="box box-paper" onClick={() => setNo(null)}>{why.text}</p> : null}
        </div>
      </div>
      <div className="files" aria-hidden>{Array.from({ length: 8 }, (_, c) => <span key={c}>{name(c, 0)[0]}</span>)}</div>
      <p className="sr-only" aria-live="polite">{seen.n ? say(seen, fen) : ""}</p>
      <Sheet open={Boolean(crowning)} onClose={putDown} label="Your pawn becomes a new piece">
        <div className="crowning box box-paper">
          <div className="flex justify-center">
            {(["q", "n", "r", "b"] as const).map((k) => (
              <button key={k} type="button" onClick={() => go(crowning!.from, crowning!.to, k)}>
                <PieceSprite set={set} kind={k} side={game.turn()} />
                {PIECE_NAMES[k]}
              </button>
            ))}
          </div>
          {/* Second, so that the queen has the focus and not the way back. */}
          <div className="order-first flex items-center justify-between pl-3">
            Pick your new piece
            <button type="button" className="icon-btn !text-ink" aria-label="Take the move back" onClick={putDown}><Sign name="close" /></button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/** "White: king g1, pawns a2, b2. Black: king e8." */
const men = (all: Step["men"]) => (["w", "b"] as const).map((side) => `${SIDE_NAMES[side]}: ${(["k", "q", "r", "b", "n", "p"] as const).flatMap((kind) => {
  const at = all.filter((m) => m.side === side && m.kind === kind).map((m) => m.at).sort();
  return at.length ? `${PIECE_NAMES[kind]}${at.length > 1 ? "s" : ""} ${at.join(", ")}` : [];
}).join(", ") || "nothing"}.`).join(" ");
