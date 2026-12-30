"use client";

import { useEffect, useState } from "react";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { OPENINGS, candidatesAt, enumeratePaths, isLearnerTurn, variationCount, type Opening, type OpeningNode } from "@/content/openings";
import { CAST } from "@/content/guides";
import { useProfileStore } from "@/state/profileStore";
import { isOpeningLearned, markOpeningLearned } from "@/lib/openingProgress";
import { recordOpeningRep } from "@/lib/openingReview";
import { offBook } from "@/domain/training/offBook";
import { fx } from "@/lib/feedback";
import { useOnClient } from "@/lib/onClient";
import { Icon } from "@/components/ui/art";
import { StageBar } from "@/components/ui/bars";
import Board, { type Mark } from "@/components/ui/Board";
import { Button, LinkButton, Meter } from "@/components/ui/controls";
import { Waiting } from "@/components/ui/Notice";
import Stage, { Caption, Note } from "@/components/ui/Stage";
import { Moves } from "@/features/play/Match";

const REWARD = 40;

export default function OpeningTrainer({ opening }: { opening: Opening }) {
  return useOnClient() ? <Rounds opening={opening} /> : <Waiting />;
}

/** A new opening is played twice: once along the lights, then the same line from memory. */
function Rounds({ opening }: { opening: Opening }) {
  const [round, setRound] = useState({ n: 0, shown: !isOpeningLearned(opening.id), line: null as OpeningNode[] | null });
  return <Line key={round.n} opening={opening} shown={round.shown} line={round.line} onAgain={(line) => setRound({ n: round.n + 1, shown: false, line })} />;
}

function Line({ opening, shown, line, onAgain }: { opening: Opening; shown: boolean; line: OpeningNode[] | null; onAgain: (line: OpeningNode[] | null) => void }) {
  const [path, setPath] = useState<OpeningNode[]>([]);
  const [misses, setMisses] = useState(0);
  const [asked, setAsked] = useState(0); // 1: which piece, 2: and where to
  const [wrong, setWrong] = useState(""); // why the last move isn't the one
  const [clean, setClean] = useState(true); // no slip and no hint
  const [first] = useState(() => !isOpeningLearned(opening.id));

  const game = new Chess();
  const last = path.map((n) => game.move(n.san)).at(-1);
  const options = candidatesAt(opening, path);
  const done = !options.length;
  const mine = !done && isLearnerTurn(opening, path.length);
  const length = Math.max(...enumeratePaths(opening.tree).map((p) => p.length));
  const next = mine ? new Chess(game.fen()).move(options[0].san) : null;
  const help = shown ? 2 : Math.max(asked, misses - 1);
  const marks: Record<string, Mark> = {};
  if (next && help > 0) marks[next.from] = "hint";
  if (next && help > 1) marks[next.to] = "ring";

  function step(node: OpeningNode) {
    setPath([...path, node]);
    setMisses(0);
    setAsked(0);
    setWrong("");
  }
  // The reply from the book: the same one as in the round before, otherwise any.
  useEffect(() => {
    if (done || mine) return;
    const t = setTimeout(() => step(options.find((o) => o.san === line?.[path.length]?.san) ?? options[Math.floor(Math.random() * options.length)]), 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for every position
  }, [path.length]);
  useEffect(() => {
    if (!done || shown) return;
    if (clean || !first) recordOpeningRep(opening.id, clean);
    if (clean && markOpeningLearned(opening.id)) {
      fx.chest();
      void useProfileStore.getState().addCoins(REWARD);
    } else (clean ? fx.win : fx.correct)();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the line is played out
  }, [done]);

  function onMove(from: Square, to: Square, promotion?: PieceSymbol) {
    const { san } = new Chess(game.fen()).move({ from, to, promotion });
    const node = options.find((o) => o.san === san);
    if (node) {
      step(node);
      return true;
    }
    fx.wrong();
    setWrong(offBook(opening, path, from + to + (promotion ?? "")));
    setMisses(misses + 1);
    setClean(false);
    return false;
  }

  const lines = variationCount(opening);
  const another = OPENINGS.find((o) => !isOpeningLearned(o.id) && o.id !== opening.id);
  const once = <Button key="once" tone={clean ? "quiet" : "gold"} small={clean} onClick={() => onAgain(clean ? null : path)}>{clean && lines > 1 ? "Play another line" : "Once more"}</Button>;
  return (
    <Stage
      bar={
        <StageBar exit="/openings" exitLabel="Leave the trainer">
          <h1>{opening.name}</h1>
          <Meter value={path.length / length} label="Moves played" className="mx-auto mt-0.5 max-w-40" />
        </StageBar>
      }
      art="world-forest"
      who={CAST[opening.guide]}
      mood={done ? "happy" : wrong ? "think" : "idle"}
      line={done ? opening.idea : mine ? (options[0].note ?? "Your move.") : path.length ? "Watch the reply." : "White goes first. Watch."}
      board={<Board fen={game.fen()} last={last} flipped={opening.side === "black"} marks={marks} canMove={mine ? next!.color : null} onMove={onMove} label={`${opening.name}, move ${path.length}.`} />}
    >
      {done ? (
        shown ? (
          <Note tone="good" title="That is the line" action={<Button tone="gold" onClick={() => onAgain(path)}>Now from memory</Button>}>The same moves once more, without the lights.</Note>
        ) : (
          <Note
            tone="good"
            title="Line complete"
            action={!clean ? once : <>
              {another ? <LinkButton tone="gold" href={`/openings/${another.id}`} aria-label={`Next opening: ${another.name}`}>Next opening</LinkButton> : <LinkButton tone="gold" href="/play">Try it in a match</LinkButton>}
              {once}
            </>}
          >
            <span className="flex flex-wrap items-center gap-x-3">
              {clean ? "Not one wrong move." : first ? "Once without a slip or a hint, and it is yours." : "It comes back tomorrow."}
              {clean && first ? <span className="flex items-center gap-1"><Icon name="coin" size={12} label="Coins" />+{REWARD}</span> : null}
            </span>
          </Note>
        )
      ) : (
        <>
          {wrong ? <Note tone="bad" title={shown || !help ? "Not the plan here" : help > 1 ? "Go to the ring" : "Try the lit piece"}>{wrong}</Note> : <Caption className="w-full">{shown ? "Follow the lights." : "From memory. Which move fits the plan?"}{path.length ? <Moves history={path} /> : null}</Caption>}
          {shown ? null : <Button small aria-disabled={!mine} onClick={() => { if (mine) { setAsked(asked + 1); setClean(false); } }}><Icon name="bulb" size={12} />{asked ? "Show me the square" : "Hint"}</Button>}
        </>
      )}
    </Stage>
  );
}
