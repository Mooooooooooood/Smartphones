"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import atlas from "@/art/atlas.json";
import { MACHINES, RANKS, type Prize, type PrizeKind } from "@/content/capsules";
import { nameOf } from "@/content/guides";
import { OPPONENTS } from "@/content/opponents";
import { nextRecommended } from "@/domain/academy/progression";
import { inside, odds, tokensLeft } from "@/domain/progression/capsules";
import { academyStateFrom, useProfileStore } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { useWardrobe, wear, type Wearable } from "@/lib/wardrobe";
import { Count, Friend, Hero, Icon, scenery, Sign, Sprite } from "@/components/ui/art";
import { StageBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton, Sheet } from "@/components/ui/controls";
import { Waiting } from "@/components/ui/Notice";
import { Lamps, readFromTop, SAYS } from "@/components/ui/Stage";
import { Burst } from "@/features/home/Moments";
import { Sample } from "@/features/shop/ShopSheet";

const at = (x: number, y: number, w = 0) => ({ "--x": x, "--y": y, "--w": w }) as CSSProperties;
const NAMES = { pawn: "Pawn", knight: "Knight", rook: "Rook", queen: "Queen" };
/** Where the capsules lie in the glass, the last one on top. */
const GLASS = [[12, 53], [22, 55], [32, 55], [41, 52], [16, 44], [26, 46], [36, 45], [45, 42], [21, 36], [32, 36]];
/** The stronger the piece, the longer its capsule glows before it opens, in milliseconds. */
const GLOW = { pawn: 100, knight: 250, rook: 450, queen: 700 };
const SAID: Record<PrizeKind, (place: string) => string> = {
  title: () => "A title for your profile.",
  color: () => "A colour for your hero.",
  burst: () => "They fly when there is something to celebrate.",
  board: () => "A board to play on.",
  set: () => "A chess set for your board.",
  thing: (place) => `It stands in the ${place} from now on.`,
  sky: (place) => `It flies over the ${place}, and over your lake if you like.`,
  friend: (place) => `A friend for the ${place}, and for your lake if you like.`,
};

/** What comes out of a capsule, painted. */
function Picture({ kind, prize }: { kind: PrizeKind; prize: string }) {
  const using = useWardrobe();
  const { form } = useHero();
  const pictures: Record<PrizeKind, () => ReactNode> = {
    title: () => <Icon name="medal" size={24} />,
    color: () => <Hero form={form} color={prize} />,
    // As they lie in the air: turned by the golden angle, each a little further out than the one before.
    burst: () => <span className="relative block size-[calc(44*var(--px))]">{Array.from({ length: 11 }, (_, i) => <span key={i} className="absolute" style={{ left: `calc(${Math.round(17.5 + 5.2 * Math.sqrt(i) * Math.cos(i * 2.4))} * var(--px))`, top: `calc(${Math.round(17.5 + 5.2 * Math.sqrt(i) * Math.sin(i * 2.4))} * var(--px))` }}><Sprite sheet="bursts" x={(i % 3) * 9} y={atlas.bursts.indexOf(prize) * 9} w={9} h={9} /></span>)}</span>,
    board: () => <Sample skin={prize} set={using.set} white={["n", "p"]} black={["p", "r"]} />,
    set: () => <Sample skin={using.board} set={prize} white={["n", "q"]} black={["k", "p"]} />,
    thing: () => <Sprite sheet="things" x={atlas.things.indexOf(prize) * 48} w={48} h={52} />,
    sky: () => <Sprite sheet="skies" x={atlas.skies.indexOf(prize) * 96} w={96} h={56} />,
    friend: () => <Friend who={prize} />,
  };
  return pictures[kind]();
}

/** Seven machines of ten capsules, each in a landscape that fills with what it held. */
export default function CapsuleScreen() {
  const hydrated = useProfileStore((s) => s.hydrated);
  useEffect(() => { void useProfileStore.getState().hydrate(); }, []);
  return hydrated ? <Machines /> : <Waiting />;
}

function Machines() {
  const state = useProfileStore();
  const { owned, completed, bossCleared, matches, openCapsule } = state;
  const using = useWardrobe();
  const full = (o: typeof owned) => MACHINES.findIndex((m) => inside(m, o).length);
  const [number, setNumber] = useState(() => Math.max(0, full(owned)));
  const [show, setShow] = useState<{ prize: Prize; act: "turn" | "drop" | "glow" | "open" | "won" } | null>(null);
  const [fresh, setFresh] = useState("");
  const acts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const awake = useRef(false);
  const stop = () => acts.current.forEach(clearTimeout);
  useEffect(() => stop, []);

  const machine = MACHINES[number];
  const playing = show && show.act !== "won" ? show.act : undefined;
  /** What the screen may know: a prize that is still in its capsule changes nothing on the sign or in the album. */
  const known = { ...owned };
  if (playing) delete known[show!.prize.id];
  const left = inside(machine, known).length;
  const tokens = tokensLeft(state);
  const step = nextRecommended(academyStateFrom(completed, bossCleared));
  const rival = OPPONENTS.find((o) => !matches.some((m) => m.opponentId === o.id && m.result === "win"));
  const way = step.kind !== "done" ? step : rival ? { href: "/play", cta: `Beat ${nameOf(rival.id)}` } : { href: "/training", cta: "Today's training" };

  const turnTo = (n: number) => { fx.tap(); setNumber((n + MACHINES.length) % MACHINES.length); setFresh(""); };
  const use = ({ kind, ref }: Prize) => {
    if (kind === "thing") return;
    fx.tap();
    // Home and the moments do well without a friend, a kite or petals; a board and a hero always look like something.
    wear[kind](using[kind] === ref && (kind === "friend" || kind === "sky" || kind === "burst") ? "" : ref);
  };

  async function begin() {
    const prize = await openCapsule(machine.id);
    if (!prize) return;
    const act = (name: NonNullable<typeof show>["act"]) => setShow({ prize, act: name });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const glow = calm ? 100 : 1500;
    const open = glow + (calm ? 400 : 200 + GLOW[prize.rank]);
    const plan: [number, () => void][] = [
      [300, () => { awake.current = true; }],
      ...(calm ? [] : [...Array.from({ length: 8 }, (_, i): [number, () => void] => [250 + i * 112, fx.click]), [1150, () => act("drop")], [1280, fx.move], [1400, fx.move]] as [number, () => void][]),
      [glow, () => { act("glow"); fx[prize.rank](); }],
      ...(calm ? [] : [[open, () => act("open")]] as [number, () => void][]),
      [open + (calm ? 0 : 350), () => { act("won"); fx.chest(); }],
    ];
    awake.current = false;
    fx.token();
    act("turn");
    acts.current = plan.map(([ms, run]) => setTimeout(run, ms));
  }
  const skip = () => {
    if (!awake.current) return; // the second tap of an eager finger
    stop();
    setShow({ prize: show!.prize, act: "won" });
    fx.chest();
  };
  const back = () => {
    setFresh(show!.prize.id);
    setShow(null);
    setTimeout(readFromTop);
  };

  /** A prize in its landscape, or its shadow. */
  const spot = (i: number, x: number, y: number, w: number) => {
    const prize = machine.prizes[i];
    const here = owned[prize.id] && show?.prize.id !== prize.id;
    return <span className={`spot spot-${prize.kind}`} style={at(x, y, w)}><span className={here ? (fresh === prize.id ? "arrive block" : "block") : "shadow"}><Picture kind={prize.kind} prize={prize.ref} /></span></span>;
  };
  const rank = show ? RANKS.indexOf(show.prize.rank) + 1 : 0;

  return (
    <>
      <div className="talk" data-act={playing}>
        <StageBar exit="/" exitLabel="Leave the machine" right={<Count icon="token" size={16} what={tokens === 1 ? "1 token" : `${tokens} tokens`} className="gap-1 pr-2">{tokens}</Count>}><h1>Capsule machine</h1></StageBar>
        <div className="talk-figures" key={machine.id}>
          <i {...scenery(machine.art)} aria-hidden />
          {spot(6, -80, 116, 96)}
          {spot(4, -94, 20, 48)}
          {spot(5, 46, 20, 48)}
          <span className="machine" aria-hidden>
            <i><Sprite sheet="machine" w={64} h={112} /></i>
            {GLASS.slice(0, left).map(([x, y], i) => <i key={x} className={i === left - 1 ? "ball ball-last" : "ball"} style={at(x, y)}><Sprite sheet="machine" x={128} w={11} h={11} /></i>)}
            <i><Sprite sheet="machine" x={64} w={64} h={112} /></i>
            <i className="crank" style={at(21, 73)}><Sprite sheet="handle" w={22} h={22} /></i>
            {playing === "turn" ? <i className="paid" style={at(43, 77)}><Icon name="token" size={12} /></i> : null}
            {show && playing && playing !== "turn" ? (
              <span className={`egg egg-${show.prize.rank}`} style={at(16, 86)}>
                {playing === "drop" ? null : <i className="rays" />}
                {playing === "glow" ? <Sign name={show.prize.rank} className="stamp" /> : null}
                {playing === "open"
                  ? <><Sprite sheet="capsules" x={rank * 32} y={32} w={32} h={32} /><Sprite sheet="capsules" x={rank * 32} y={64} w={32} h={32} className="lid" /></>
                  : <Sprite sheet="capsules" x={playing === "drop" ? 0 : rank * 32} w={32} h={32} />}
              </span>
            ) : null}
          </span>
          {spot(7, -72, 3, 36)}
          {spot(9, 38, 3, 36)}
        </div>

        <div className="talk-foot">
          <section id={SAYS} tabIndex={-1} className="box p-2">
            <div className="flex items-center justify-between">
              <button type="button" aria-label="Previous machine" className="icon-btn" onClick={() => turnTo(number - 1)}><Sign name="back" /></button>
              <div className="min-w-0 flex-1 text-center">
                <h2 className="text-m">{machine.label}</h2>
                <Lamps label={`Machine ${number + 1} of ${MACHINES.length}`} states={MACHINES.map((m, i) => (i === number ? "now" : inside(m, known).length ? "next" : "good"))} />
              </div>
              <button type="button" aria-label="Next machine" className="icon-btn" onClick={() => turnTo(number + 1)}><Sign name="next" /></button>
            </div>
            <ul aria-label="Capsules left" className="evenly mt-1 gap-x-2">
              {odds(machine, known).map(({ rank, left: n }) => (
                <li key={rank}>
                  <div role="img" aria-label={`${NAMES[rank]}: ${n} of ${left}`} className="grid justify-items-center">
                    <span className="relative"><Sprite sheet="capsules" x={(RANKS.indexOf(rank) + 1) * 32 + 5} y={5} w={22} h={24} /><Sign name={rank} className="absolute top-1 left-[calc(5*var(--px))] text-ink" /></span>
                    {n} of {left}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-1 px-1 text-center text-balance text-soft">
              {!left ? "This machine is empty. All ten are yours."
                : tokens || playing ? "Every capsule is as likely as the next, and nothing comes twice."
                : "Tokens come from lessons, trials, first wins, and skills that last a week."}
            </p>
          </section>
          {playing ? <Button disabled className="!font-s !text-s">Your prize is already chosen</Button>
            : full(owned) < 0 ? <LinkButton tone="gold" href="/">To your lake</LinkButton>
            : tokens && !left ? <Button tone="gold" onClick={() => turnTo(full(owned))}>To the {MACHINES[full(owned)].label}</Button>
            : tokens ? <Button tone="gold" onClick={begin}><Icon name="token" />Use a token</Button>
            : <LinkButton tone="gold" href={way.href}>{way.cta}</LinkButton>}
        </div>
      </div>

      <section className="page !pt-3 !pb-[calc(24px+env(safe-area-inset-bottom))]">
        <h2 id="inside" className="flex flex-wrap items-baseline justify-between gap-x-3 text-m">What is inside<span className="font-s text-s text-soft">{10 - left} of 10 found</span></h2>
        <ul aria-labelledby="inside" className="mt-2 grid grid-flow-dense grid-cols-2 gap-1 @min-[390px]:@min-[20.5em]:grid-cols-3 big:grid-cols-1">
          {machine.prizes.map((p) => {
            const mine = Boolean(known[p.id]);
            const used = mine && p.kind !== "thing" && using[p.kind as Wearable] === p.ref;
            const inner = (
              <>
                <span className={`grid h-[calc(60*var(--px))] place-items-center ${mine ? "" : p.kind === "board" || p.kind === "set" ? "faded" : "unlit"}`}><Picture kind={p.kind} prize={p.ref} /></span>
                <span>{p.label}</span>
                <span className={`flex items-center gap-1 ${mine ? "text-good" : "text-soft"}`}>
                  {mine ? used ? <><Sign name="check" />In use</> : p.kind === "thing" ? <><Sign name="check" />Found</> : <span className="flex min-h-[calc(12*var(--px))] items-center">Use it</span> : <><Sign name={p.rank} className={`rank-${p.rank}`} />{NAMES[p.rank]}</>}
                </span>
              </>
            );
            const look = `box grid justify-items-center gap-1 p-2 text-center ${used ? "box-raised [--edge:#fff]" : ""}`;
            return (
              <li key={p.id} className={`grid ${p.kind === "title" || p.kind === "sky" ? "col-span-2 big:col-span-1" : ""}`}>
                {mine && p.kind !== "thing" ? <button type="button" aria-pressed={used} className={look} onClick={() => use(p)}>{inner}</button> : <div className={look}>{inner}</div>}
              </li>
            );
          })}
        </ul>
      </section>

      {playing ? <button type="button" autoFocus aria-label="Show the prize" className="fixed inset-0 z-50" onClick={skip} /> : null}
      {show?.act === "won" ? (
        <Sheet open onClose={back} label={show.prize.label} className="moment">
          <div className={`box p-4 text-center egg-${show.prize.rank}`}>
            <p className="flex items-center justify-center gap-2"><Sign name={show.prize.rank} className={`rank-${show.prize.rank}`} />{NAMES[show.prize.rank]} capsule</p>
            <div className={`relative mx-auto mt-4 grid min-h-40 w-fit place-items-center ${show.prize.kind === "sky" ? "[--px:3px]" : "[--px:4px]"}`}><i className="rays" /><Burst of={show.prize.kind === "burst" ? show.prize.ref : undefined} /><span className="arrive"><Picture kind={show.prize.kind} prize={show.prize.ref} /></span></div>
            <h2 className="mt-2 text-l">{show.prize.label}</h2>
            <p className="mt-1 text-balance text-soft">{SAID[show.prize.kind](machine.label)}</p>
            <div className="mt-4 grid gap-2">
              {show.prize.kind === "thing" ? <Button tone="gold" onClick={back}>See where it stands</Button> : <Button tone="gold" onClick={() => { use(show.prize); back(); }}>Use it</Button>}
              <div className="evenly gap-2">
                <LinkButton small href="/">Stop here</LinkButton>
                {show.prize.kind === "thing" ? null : <Button small onClick={back}>Keep it for later</Button>}
              </div>
            </div>
          </div>
        </Sheet>
      ) : null}
    </>
  );
}
