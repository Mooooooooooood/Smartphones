"use client";

import { useEffect, useRef, useState } from "react";
import type { PieceSymbol } from "chess.js";
import { nameOf } from "@/content/guides";
import { opponentById, remark, type Opponent } from "@/content/opponents";
import { PIECE_NAMES, WORTH } from "@/domain/chess/men";
import { isRealMatch } from "@/domain/training/daily";
import { useProfileStore } from "@/state/profileStore";
import { useGameStore, type MatchResultState } from "@/state/gameStore";
import { fx } from "@/lib/feedback";
import { Character, Hero, Icon, Sign, Tile, type SignName } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Ask, Button, LinkButton } from "@/components/ui/controls";
import Stage, { Caption, Note, readFromTop, Speech, Talk } from "@/components/ui/Stage";
import Moments, { Burst } from "@/features/home/Moments";

export function Match() {
  const { snap, opponentId, userColor, botThinking, result, hint, hintThinking, warning, helped, move, requestHint, undo, playOn, exitMatch, resignMatch } = useGameStore();
  const [flip, setFlip] = useState(false);
  const [asking, setAsking] = useState<"leave" | "resign" | "hint" | "undo" | null>(null);
  const [seen, setSeen] = useState(false); // the last position; then the result
  if (seen && !result) setSeen(false); // a new match
  const rival = opponentById(opponentId)!;
  const name = nameOf(rival.id);
  useEffect(() => { if (warning) fx.wrong(); }, [warning]);
  if (result && seen) return <Result result={result} rival={rival} />;

  const said = remark(rival, snap.history, userColor);
  const mine = !result && !botThinking && snap.turn === userColor;
  const reply = warning?.reply && { from: warning.reply.slice(0, 2), to: warning.reply.slice(2, 4) };
  const decide = (what: () => void) => () => { what(); readFromTop(); };
  const help = { hint: () => void requestHint(), undo };
  /** The first help in a match has its price, so it is asked for twice. */
  const ask = (what: "hint" | "undo") => () => { if (mine) (helped || hint ? help[what] : () => setAsking(what))(); };
  return (
    <Stage
      bar={
        <StageBar exit={result ? exitMatch : () => setAsking("leave")} exitLabel="Leave the match" right={<Flip onFlip={() => setFlip(!flip)} />}>
          <h1>{name}</h1>
          <p className="text-soft" role="status">{result ? "Game over" : warning ? <>Bea warns you<span className="sr-only">: {warning.text}</span></> : botThinking ? `${name} is thinking…` : mine ? (snap.status === "check" ? "You are in check" : "Your move") : `${name} moves`}</p>
        </StageBar>
      }
      art={rival.home}
      who={warning ? "bea" : rival.id}
      mood={warning ? "shock" : result ? (result.outcome === "win" ? "sad" : result.outcome === "loss" ? "happy" : "idle") : botThinking && said.mood !== "shock" ? "think" : said.mood}
      line={warning ? `Wait. ${warning.text}` : result ? rival.says[result.outcome] : said.line}
      aside
      board={<Board fen={snap.fen} last={snap.lastMove} flipped={(userColor === "b") !== flip} marks={hintMarks(reply || hint)} canMove={mine ? userColor : null} onMove={move} label={`Match against ${name}.`} />}
    >
      {result ? (
        <Note tone={result.outcome === "win" ? "good" : "over"} title={result.outcome === "win" ? "You won" : result.outcome === "loss" ? `${name} won` : "A draw"} action={<Button tone="gold" onClick={() => setSeen(true)}>Continue</Button>}>{ending(result)}</Note>
      ) : warning ? (
        <Note tone="hint" action={<><Button onClick={decide(playOn)}>Play on</Button><Button tone="gold" onClick={decide(undo)}>Take it back</Button></>}>
          {helped ? "Take it back?" : "Take it back? With help, this match can't raise your strength."}
        </Note>
      ) : (
        <>
          {hint ? <HintNote hint={hint} /> : <Score you={userColor} rival={name} />}
          <div className="evenly gap-2">
            {rival.coach ? <Button small aria-disabled={!mine || snap.history.length < 2} onClick={() => snap.history.length > 1 && ask("undo")()}><Sign name="undo" />Undo</Button> : null}
            <Button small aria-disabled={!mine || hintThinking} onClick={ask("hint")}><Icon name="bulb" size={12} />{hintThinking ? "Looking…" : hint ? "Thanks" : "Hint"}</Button>
            <Button small onClick={() => setAsking("resign")}><Sign name="flag" />Resign</Button>
          </div>
        </>
      )}
      <Ask open={asking === "leave"} title="Leave the match?" no="Keep playing" yes="Leave" onNo={() => setAsking(null)} onYes={exitMatch}>It ends here and doesn&apos;t count.</Ask>
      <Ask open={asking === "hint" || asking === "undo"} title="Play with help?" no="No help" yes="Help me" tone="gold" onNo={() => setAsking(null)} onYes={() => { setAsking(null); help[asking as "hint" | "undo"](); }}>With help, this match can&apos;t raise your strength. XP and coins stay the same.</Ask>
      <Ask open={asking === "resign"} title="Give up?" no="Keep playing" yes="Resign" onNo={() => setAsking(null)} onYes={() => { setAsking(null); resignMatch(); }}>{name} wins the match. You can still look through it afterwards.</Ask>
    </Stage>
  );
}

/** Both sides are the player's. The position waits until they come back. */
export function Practice() {
  const { snap, hint, hintThinking, move, requestHint, undo, reset, exitMatch } = useGameStore();
  const [flip, setFlip] = useState(false);
  const side = snap.turn === "w" ? "White" : "Black";
  const over = { checkmate: `Checkmate. ${side === "White" ? "Black" : "White"} wins.`, stalemate: `Stalemate: ${side} has no move, but no check either. A draw.`, draw: "A draw.", check: `${side} is in check.`, playing: "" }[snap.status];
  return (
    <Stage
      bar={<StageBar exit={exitMatch} exitLabel="Leave the board" right={<Flip onFlip={() => setFlip(!flip)} />}><h1>Practice board</h1><p className="text-soft" role="status">{snap.isGameOver ? "Game over" : `${side} to move`}</p></StageBar>}
      art="world-meadow"
      who="bea"
      mood={snap.isGameOver ? "happy" : "idle"}
      line={over || "Both sides are yours. Try whatever you like."}
      board={<Board fen={snap.fen} last={snap.lastMove} flipped={flip} marks={hintMarks(hint)} canMove={snap.isGameOver ? null : "both"} onMove={move} label="Practice board." />}
    >
      {hint ? <HintNote hint={hint} /> : <Score you="w" rival="Black" player="White" />}
      <div className="evenly gap-2">
        <Button small aria-disabled={!snap.history.length} onClick={undo}><Sign name="undo" />Undo</Button>
        <Button small aria-disabled={hintThinking || snap.isGameOver} onClick={() => void requestHint()}><Icon name="bulb" size={12} />{hintThinking ? "Looking…" : hint ? "Thanks" : "Hint"}</Button>
        <Button small tone={snap.isGameOver ? "gold" : "quiet"} aria-disabled={!snap.history.length} onClick={reset}><Sign name="again" />New</Button>
      </div>
    </Stage>
  );
}

const Flip = ({ onFlip }: { onFlip: () => void }) => <button type="button" className="icon-btn" aria-label="Turn the board" onClick={() => { fx.tap(); onFlip(); }}><Sign name="flip" /></button>;

type Hint = NonNullable<ReturnType<typeof useGameStore.getState>["hint"]>;
const hintMarks = (hint: { from: string; to: string } | null): Record<string, Mark> => (hint ? { [hint.from]: "hint", [hint.to]: "ring" } : {});
function HintNote({ hint }: { hint: Hint }) {
  const name = useGameStore((s) => PIECE_NAMES[s.game.get(hint.from)!.type]);
  return <Note tone="hint" title={`${name[0].toUpperCase()}${name.slice(1)} from ${hint.from} to ${hint.to}`}>{hint.why || "The strongest move I can find."}</Note>;
}

const SIGN: Record<PieceSymbol, SignName> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/** What each side has taken, and the moves so far. */
function Score({ you, rival, player = "You" }: { you: "w" | "b"; rival: string; player?: string }) {
  const { capturedByWhite, capturedByBlack, history } = useGameStore((s) => s.snap);
  const [mine, theirs] = you === "w" ? [capturedByWhite, capturedByBlack] : [capturedByBlack, capturedByWhite];
  const worth = (all: PieceSymbol[]) => all.reduce((n, p) => n + WORTH[p], 0);
  const lead = worth(mine) - worth(theirs);
  const row = (name: string, taken: PieceSymbol[], ahead: number) => (
    <li className="flex min-h-6 items-center gap-2">
      <span className="w-[4.3em] text-soft">{name}</span>
      <span className="flex flex-1 items-center" role="img" aria-label={taken.length ? `took ${taken.map((p) => PIECE_NAMES[p]).join(", ")}` : "took nothing yet"}>{[...taken].sort((a, b) => WORTH[b] - WORTH[a]).map((p, i) => <Sign key={i} name={SIGN[p]} className="!size-4" />)}</span>
      {ahead > 0 ? <span className="text-good">+{ahead}</span> : null}
    </li>
  );
  if (!history.length) return <Caption>Tap a piece to see where it can go.</Caption>;
  return (
    <Caption className="w-full">
      <Moves history={history} />
      <ul>{theirs.length ? row(rival, theirs, -lead) : null}{mine.length ? row(player, mine, lead) : null}</ul>
    </Caption>
  );
}

export function Moves({ history }: { history: { san: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ left: ref.current.scrollWidth }); }, [history.length]);
  return (
    <div ref={ref} role="group" aria-label="Moves" tabIndex={0} className="scroll-x min-h-6 items-center whitespace-pre text-soft">
      {history.map((m, i) => <span key={i} className={i === history.length - 1 ? "text-cream" : ""}>{i % 2 ? "" : `${i / 2 + 1}. `}{m.san}{"  "}</span>)}
    </div>
  );
}

const ENDS: Record<string, string> = {
  stalemate: "Stalemate: no legal move left, but no check either.",
  material: "Too few pieces are left for a checkmate.",
  repetition: "The same position stood on the board three times.",
  fifty: "Fifty moves without a capture or a pawn move.",
};
const ending = ({ reason, moves }: MatchResultState) => reason === "checkmate" ? `Checkmate in ${Math.ceil(moves / 2)} moves.` : reason === "resignation" ? "You resigned." : ENDS[reason];

function Result({ result, rival }: { result: MatchResultState; rival: Opponent }) {
  const { startMatch, exitMatch, userColor } = useGameStore();
  const latest = useProfileStore((s) => s.matches[0]?.id);
  const hero = useHero();
  const { outcome, pending } = result;
  const change = result.ratingAfter - result.ratingBefore;
  useEffect(() => { ({ win: fx.win, loss: fx.lose, draw: fx.draw })[outcome](); }, [outcome]);
  const tiles = [
    { what: "XP", icon: "star", value: `+${result.xpAwarded}` },
    { what: "Coins", icon: "coin", value: `+${result.coins}` },
    { what: "Strength", icon: "trophy", value: `${result.ratingAfter}`, more: change ? ` (${change > 0 ? "+" : ""}${change})` : "" },
    ...(result.token ? [{ what: "Token", icon: "token", value: "+1" }] : []),
  ];
  return (
    <Talk
      bar={<StageBar exit={exitMatch} exitLabel="Leave the match"><h1>You and {nameOf(rival.id)}</h1></StageBar>}
      art={rival.home}
      figures={<><Hero {...hero} mood={outcome === "win" ? "happy" : outcome === "draw" ? "idle" : "think"} className={outcome === "win" ? "cheer" : ""} /><Character who={rival.id} mood={outcome === "win" ? "sad" : outcome === "loss" ? "happy" : "idle"} />{outcome === "win" ? <Burst count={36} /> : null}</>}
    >
      <Speech who={rival.id} title={outcome === "win" ? "Victory" : outcome === "draw" ? "A draw" : "Not this time"}><p>{rival.says[outcome]}</p>{result.helped && outcome !== "loss" ? <p className="mt-1">You had help, so your strength stays.</p> : null}{pending || result.coins ? null : <p className="mt-1">{isRealMatch(result) ? "Two matches a day bring coins. XP and strength always count." : "A match this short brings no coins."}</p>}</Speech>
      <ul className="evenly gap-1 text-center">
        {tiles.map((t) => <Tile key={t.what} {...t} {...(pending ? { value: "…", more: "" } : {})} />)}
      </ul>
      <div className="grid gap-2">
        {pending || !latest ? <Button tone="gold" disabled>Saving…</Button> : <LinkButton tone="gold" href={`/play/review?id=${latest}`}>Look through the game</LinkButton>}
        <div className="evenly gap-2">
          <Button small onClick={() => startMatch(rival.id, userColor)}>Play again</Button>
          <Button small onClick={exitMatch}>Another rival</Button>
        </div>
      </div>
      {pending ? null : <Moments />}
    </Talk>
  );
}
