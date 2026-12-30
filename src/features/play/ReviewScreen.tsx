"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PieceSymbol, Square } from "chess.js";
import type { MatchRow } from "@/data/db";
import { loadMatch } from "@/data/matchRepository";
import { nameOf } from "@/content/guides";
import { opponentById } from "@/content/opponents";
import { keyMoments, winChance, type GameAnalysis, type MoveQuality } from "@/domain/chess/analysis";
import { createEngine } from "@/domain/chess/engineClient";
import { boardOf } from "@/domain/chess/men";
import { buildReplay, describe, frameUci, moveInWords, type ReplayFrame } from "@/domain/chess/replay";
import { does, whyNot, whyRight } from "@/domain/puzzles/explain";
import { useGameStore } from "@/state/gameStore";
import { fx } from "@/lib/feedback";
import { Sign } from "@/components/ui/art";
import { StageBar } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Button, LinkButton, Meter } from "@/components/ui/controls";
import Notice, { Waiting } from "@/components/ui/Notice";
import Stage, { Note } from "@/components/ui/Stage";

export default function ReviewScreen() {
  const id = Number(useSearchParams().get("id") ?? NaN);
  const [match, setMatch] = useState<MatchRow | null>();
  useEffect(() => {
    const { result, exitMatch } = useGameStore.getState();
    if (result) exitMatch(); // from here the way back leads to the rivals, not to a finished board
    let here = true;
    void loadMatch(id).then((m) => { if (here) setMatch(m); });
    return () => { here = false; };
  }, [id]);
  const frames = useMemo(() => match && buildReplay(match), [match]);
  if (match === undefined) return <Waiting />;
  if (!match || !frames)
    return (
      <Notice title={match ? "Only the result is left" : "This game isn't here"} who="cassius" action={<LinkButton tone="gold" href="/play">To the rivals</LinkButton>}>
        {match ? "Pawnquest didn't write down the moves of this old match. Every new match can be looked through." : "It may have been played on another device, or your progress was erased since."}
      </Notice>
    );
  return <Review key={id} match={match} frames={frames} />;
}

const NOTATION: Partial<Record<MoveQuality, string>> = { inaccuracy: "?!", mistake: "?", blunder: "??" };
const VERDICT: Record<MoveQuality, string> = { best: "The best move.", good: "A good move.", inaccuracy: "Not bad, but there was more.", mistake: "A mistake.", blunder: "That cost a lot." };
const COUNT = ["", "One moment", "Two moments", "Three moments"];
/** What a slip cost, measured in men. */
const price = (cp: number) => `It cost about ${cp < 200 ? "a pawn" : cp < 400 ? "a bishop" : cp < 700 ? "a rook" : "a queen"}.`;

/** The whole game to step through. Before each of the player's costliest moves the board stops and asks for a better one. */
function Review({ match, frames }: { match: MatchRow; frames: ReplayFrame[] }) {
  const router = useRouter();
  const [engine] = useState(createEngine);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [checked, setChecked] = useState(0);
  const [ply, setPly] = useState(0);
  const [tried, setTried] = useState<{ fen: string; from: string; to: string; ok?: boolean; best?: boolean } | null>(null);
  const [misses, setMisses] = useState(0);
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState(""); // about the last try

  // At most 450 ms for each side's move: 30 moves take under 30 s on any phone.
  useEffect(() => {
    void engine.run("review", frames.slice(1).map(frameUci), { depth: 3, timeMs: 450 }, setChecked).then(setAnalysis);
    return engine.close;
  }, [engine, frames]);

  const side = match.userColor;
  const rival = nameOf(match.opponentId);
  const total = frames.length - 1;
  const frame = frames[ply];
  const moments = useMemo(() => (analysis ? keyMoments(analysis, side) : []), [analysis, side]);
  const asks = moments.includes(ply); // the position before one of them
  const best = analysis?.perMove[ply]?.bestUci ?? "";
  // The player's move that the screen talks about: the next one while it asks for a better one, otherwise the last.
  const at = asks ? ply : ply - 1;
  const judged = analysis?.perMove[at];
  const slip = judged?.side === side && /mistake|blunder/.test(judged.classification);
  const why = useMemo(() => (slip || asks ? whyNot(frames[at].fen, frameUci(frames[at + 1]), []) : null), [slip, asks, frames, at]);
  const next = moments.find((m) => m > ply);
  const leave = () => (history.length > 1 ? router.back() : router.push("/play"));
  const goTo = (n: number) => { setPly(Math.max(0, Math.min(total, n))); setTried(null); setMisses(0); setShown(false); setSaid(""); };

  function attempt(from: Square, to: Square, promotion?: PieceSymbol) {
    const game = boardOf(frame.fen);
    const uci = `${from}${to}${promotion ?? ""}`;
    if (uci === frameUci(frames[ply + 1])) { setSaid("That is the move from the game."); return false; }
    game.move({ from, to, promotion });
    const now = { fen: game.fen(), from, to };
    const judge = (ok: boolean) => {
      setTried({ ...now, ok, best: uci === best });
      if (ok) return fx.correct();
      fx.wrong();
      setMisses((n) => n + 1);
      setSaid(whyNot(frame.fen, uci, [])?.text ?? "Nothing is lost, but there is more here.");
      setTimeout(() => setTried((t) => (t?.fen === now.fen ? null : t)), 900);
    };
    setTried(now);
    if (uci === best) judge(true);
    else void engine.run("review", [uci], { depth: 3, timeMs: 450, startFen: frame.fen }).then(({ perMove: [m] }) => judge(m.cpLoss < 50));
    return true;
  }

  const better = asks && best ? moveInWords(frame.fen, best) : "";
  const line = () => {
    if (asks) {
      if (tried?.ok) return "Much better.";
      if (tried && tried.ok === undefined) return "Let me see…";
      if (shown) return "Do you see it now?";
      if (said) return `${said}${misses > 1 ? " Try the lit piece." : ""}`;
      return `${why?.text ?? `You played ${moveInWords(frame.fen, frameUci(frames[ply + 1]))}. ${price(judged!.cpLoss)}`} Make a better move.`;
    }
    if (ply) {
      const mine = frame.color === side;
      const what = describe(frame, mine, rival);
      if (!judged) return what;
      const better = /mistake|blunder/.test(judged.classification) ? ` Better was ${moveInWords(frames[ply - 1].fen, judged.bestUci)}.` : "";
      if (slip) return `${why?.text ?? `${what} ${price(judged.cpLoss)}`}${better}`;
      return mine || better ? `${what} ${VERDICT[judged.classification]}${better}` : what;
    }
    if (!analysis) return "Let me look through your game.";
    const good = (mine: boolean) => { const all = analysis.perMove.filter((m) => (m.side === side) === mine); return `${all.filter((m) => /best|good/.test(m.classification)).length} of ${all.length}`; };
    return `Good moves: you ${good(true)}, ${rival} ${good(false)}. ${moments.length ? `${COUNT[moments.length]} cost you the most.` : "No big slip anywhere."}`;
  };
  /** What a better move does: it wins something, keeps what the move from the game gave away, or does something on the board. */
  const gain = (uci: string) => whyRight({ fen: frame.fen, line: [uci] }) || (why?.cost && !whyNot(frame.fen, uci, [])?.cost ? (why.cost > 99 ? "Then there is no checkmate." : "Then no piece is lost.") : does(frame.fen, uci)) || "The strongest move in this position.";

  const played = asks ? undefined : judged;
  const sign = judged ? (NOTATION[judged.classification] ?? "") : "";
  const marks: Record<string, Mark> = !asks
    ? played && frame.color === side && played.classification !== "inaccuracy" ? { [frame.to!]: NOTATION[played.classification] ? "bad" : "good" } : {}
    : tried ? { [tried.from]: "from", [tried.to]: tried.ok === undefined ? "to" : tried.ok ? "good" : "bad" }
    : shown ? { [best.slice(0, 2)]: "hint", [best.slice(2, 4)]: "ring" }
    : { [frames[ply + 1].to!]: "bad", ...(misses > 1 ? { [best.slice(0, 2)]: "hint" } : {}) };
  const onwards = next !== undefined ? <Button tone="gold" className="flex-1" onClick={() => goTo(next)}>{ply < moments[0] ? "First moment" : "Next moment"}</Button> : <Button tone="gold" className="flex-1" onClick={leave}>Done</Button>;

  return (
    <Stage
      bar={
        <StageBar exit={leave} exitLabel="Leave the review">
          <h1>You and {rival}</h1>
          <p className="text-soft" role="status">{!analysis ? `Checking move ${Math.ceil(checked / 2) || 1} of ${Math.ceil(total / 2)}…` : at >= 0 ? `Move ${Math.ceil((at + 1) / 2)} of ${Math.ceil(total / 2)}: ${frames[at + 1].san}${sign}` : { win: "You won", loss: `${rival} won`, draw: "A draw" }[match.result]}</p>
        </StageBar>
      }
      art={opponentById(match.opponentId)?.home ?? "world-meadow"}
      who="cassius"
      mood={tried?.ok ? "happy" : !analysis || (tried && tried.ok === undefined) ? "think" : asks && !shown ? "smug" : "idle"}
      line={line()}
      board={<Board fen={tried?.fen ?? frame.fen} flipped={side === "b"} last={frame.from && !tried ? { from: frame.from, to: frame.to! } : null} marks={marks} canMove={asks && !tried && !shown ? side : null} onMove={attempt} label={`Your game against ${rival}.`} />}
    >
      {tried?.ok || shown ? (
        <Note tone={shown ? "hint" : "good"} title={shown ? "This was better" : "That is better"} action={onwards}>
          {shown ? `${better[0].toUpperCase()}${better.slice(1)}. ${gain(best)}` : tried?.best ? gain(best) : `The strongest was ${better}. ${gain(best)}`}
        </Note>
      ) : (
        <>
          {analysis ? <Scrub analysis={analysis} side={side} moments={moments} ply={ply} says={ply ? `Move ${Math.ceil(ply / 2)}. ${describe(frame, frame.color === side, rival)}` : "The start"} onChange={goTo} /> : (
            <div className="scrub grid items-center"><Meter value={checked / total} label="Game review progress" /></div>
          )}
          <div className="flex">
            <Button className="w-14" aria-label="One move back" aria-disabled={!ply} onClick={() => goTo(ply - 1)}><Sign name="back" /></Button>
            <Button className="w-14" aria-label="One move on" aria-disabled={ply >= total} onClick={() => goTo(ply + 1)}><Sign name="next" /></Button>
            {asks ? <Button className="flex-1" onClick={() => setShown(true)}>Show me</Button> : analysis ? onwards : <Button tone="gold" className="flex-1" disabled>Thinking…</Button>}
          </div>
        </>
      )}
    </Stage>
  );
}

/** How the game went for the player, move by move: up is good. The slider lies on top. */
function Scrub({ analysis, side, moments, ply, says, onChange }: { analysis: GameAnalysis; side: "w" | "b"; moments: number[]; ply: number; says: string; onChange: (ply: number) => void }) {
  const chances = analysis.perMove.map((m) => 100 - winChance(side === "w" ? m.evalCp : -m.evalCp));
  const total = chances.length;
  const steps = `M0 50${chances.map((y, i) => `H${i + 0.5}V${y.toFixed(1)}`).join("")}H${total}`;
  return (
    <div className="scrub">
      <svg viewBox={`0 -4 ${total} 108`} preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden>
        <path d={`${steps}V104H0Z`} fill="var(--color-line)" />
        <path d={`M0 50H${total}`} stroke="var(--color-soft)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={steps} fill="none" stroke="var(--color-cream)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {moments.map((m) => <i key={m} style={{ left: `calc(${((m + 1) / total) * 100}% - ${((m + 1) / total) * 12 - 2}px)`, top: `calc((var(--high) - 8px) * ${chances[m] / 100})` }} />)}
      <input type="range" min={0} max={total} value={ply} aria-label="Move" aria-valuetext={says} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
