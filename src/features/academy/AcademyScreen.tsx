"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import atlas from "@/art/atlas.json";
import { WORLDS, worldOf } from "@/content/academy/worlds";
import { useProfileStore, academyStateFrom } from "@/state/profileStore";
import { bossStatus, isTierUnlocked, lessonStatus, nextRecommended, tierProgress } from "@/domain/academy/progression";
import { training } from "@/domain/training/practice";
import { dueSkills, SKILL, STAGES, stageOf } from "@/domain/training/srs";
import { fx } from "@/lib/feedback";
import { Building, Hero, Icon, Sign, Sprite } from "@/components/ui/art";
import { TopBar, useHero } from "@/components/ui/bars";
import { Button, LinkButton, Meter, Row, Sheet } from "@/components/ui/controls";
import { Waiting } from "@/components/ui/Notice";
import { Burst } from "@/features/home/Moments";

/** A reward on the way: after the fourth lesson of the first world. */
const CHEST = { tier: 0, after: 4, id: "tier0-mid", xp: 40, at: [206, 304] };

/** Lessons and openings share the Academy tab. */
export function AcademyTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Academy" className="mt-3 flex gap-1">
      {[["/academy", "Lessons"], ["/openings", "Openings"]].map(([href, name]) => <LinkButton key={href} small href={href} className="flex-1" aria-current={path.startsWith(href) ? "page" : undefined}>{name}</LinkButton>)}
    </nav>
  );
}

export default function AcademyScreen() {
  const { completed, bossCleared, cards, claimedRewards, claimReward, hydrated } = useProfileStore();
  const hero = useHero();
  const state = academyStateFrom(completed, bossCleared);
  const next = nextRecommended(state);
  const frontier = next.lesson?.tier ?? next.boss?.tier ?? WORLDS.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const [chest, setChest] = useState(false);
  const here = useRef<HTMLLIElement>(null);
  const world = worldOf(picked ?? frontier);
  useEffect(() => {
    const stop = here.current?.firstElementChild; // the list item itself has no height
    if (stop && stop.getBoundingClientRect().bottom > innerHeight - 140) stop.scrollIntoView({ block: "center" });
  }, [hydrated, world.tier]);
  if (!hydrated) return <Waiting />;

  const { stops } = atlas.worlds[world.art as keyof typeof atlas.worlds];
  const { done, total, pct } = tierProgress(world.tier, state);
  const due = dueSkills(cards);
  const stage = (id: string) => stageOf(Boolean(completed[id]), cards[SKILL + id]);
  const towers = world.lessons.filter((l) => stage(l.id) === 4).length;
  const open = isTierUnlocked(world.tier, state);
  const trial = world.boss ? bossStatus(world.boss.id, state) : "locked";
  const claimed = Boolean(claimedRewards[CHEST.id]);
  const turn = (by: number) => { fx.tap(); setPicked(world.tier + by); };

  return (
    <div className="academy" onPointerDown={() => setSaid("")}>
      <div className="page">
        <TopBar />
        <AcademyTabs />
        <h1 className="sr-only">Academy</h1>
        {due.length ? <div className="mt-3"><Row href="/training" picture={<Icon name="lamp" size={24} />} title="Today's training">{training(due).length} short tasks from your lessons</Row></div> : null}
        <section aria-label="World" className="box mt-3 flex items-center py-2 wide:hidden">
          <button type="button" className={`icon-btn ${world.tier ? "" : "hush"}`} aria-label="World before this one" onClick={() => turn(-1)}><Sign name="back" /></button>
          <div className="min-w-0 flex-1 text-center">
            <h2 className="text-m big:text-s">{world.name}</h2>
            <p className="mb-2 text-soft">{open ? <>{done} of {total} lessons{towers ? `, ${towers} tower${towers > 1 ? "s" : ""}` : ""}</> : "Not open yet"}</p>
            <Meter value={pct} fill="var(--color-good)" />
          </div>
          <button type="button" className={`icon-btn ${world.tier + 1 < WORLDS.length ? "" : "hush"}`} aria-label="World after this one" onClick={() => turn(1)}><Sign name="next" /></button>
        </section>
        <ul className="mt-3 hidden gap-2 wide:grid">
          {WORLDS.map((w) => {
            const p = tierProgress(w.tier, state);
            return (
              <li key={w.tier}>
                <Button small aria-pressed={w.tier === world.tier} className="w-[calc(100%-2*var(--px))] !flex-col !items-stretch !gap-1 !py-2 !text-left" onClick={() => setPicked(w.tier)}>
                  <span className="flex justify-between gap-3"><span className="text-m font-m">{w.name}</span>{isTierUnlocked(w.tier, state) ? <span>{p.done} of {p.total}</span> : <Sign name="lock" label="Locked" />}</span>
                  <Meter value={p.pct} fill="var(--color-good)" />
                </Button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="map-frame">
        <div className={`map a-world-${world.art}`} data-open={open} style={{ "--tall": atlas.worlds[world.art as keyof typeof atlas.worlds].height } as CSSProperties}>
          <Weather art={world.art} />
          <ol>
            {world.lessons.map((l, i) => {
              const status = lessonStatus(l, state);
              const now = l === next.lesson;
              return (
                <li key={l.id} ref={now ? here : undefined}>
                  <Stop at={stops[i]} href={status === "locked" ? undefined : `/academy/${l.id}`} onLocked={fx.wrong} picture={status === "completed" ? <Building world={world.tier} stage={stage(l.id)} dark={due.includes(l.id)} /> : <Sprite sheet="stones" x={status === "locked" ? 0 : 36} w={36} h={28} />}>
                    <span className={status === "locked" ? "text-soft" : ""}>{l.title}</span>
                    {status === "completed" ? <span className={due.includes(l.id) ? "text-gold" : "text-soft"}><span className="sr-only">, </span>{STAGES[stage(l.id)]}{due.includes(l.id) ? ", dark" : ""}</span> : null}
                    {now ? <span className="btn btn-gold btn-small">Start</span> : null}
                  </Stop>
                  {now ? <Traveller at={stops[i]}><Hero {...hero} /></Traveller> : null}
                </li>
              );
            })}
            {world.boss ? (
              <li ref={world.boss === next.boss ? here : undefined}>
                <Stop at={stops[world.lessons.length]} href={trial === "locked" ? undefined : `/academy/boss/${world.boss.id}`} onLocked={fx.wrong} picture={<Sprite sheet="gates" x={trial === "completed" ? 48 : 0} w={48} h={48} />}>
                  <span className={trial === "locked" ? "text-soft" : ""}>Vera&apos;s trial</span>
                  {trial === "completed" ? <span className="flex items-center gap-1 text-good"><Sign name="check" />Passed</span> : null}
                  {world.boss === next.boss ? <span className="btn btn-gold btn-small">Take the trial</span> : trial === "ready" ? <span className="text-soft">Skip ahead</span> : null}
                </Stop>
                {world.boss === next.boss ? <Traveller at={[stops[world.lessons.length][0], stops[world.lessons.length][1] + 14]}><Hero {...hero} /></Traveller> : null}
              </li>
            ) : null}
            {world.tier === CHEST.tier ? (
              <li>
                <button type="button" className="chest" style={{ "--x": CHEST.at[0], "--y": CHEST.at[1] } as CSSProperties} aria-label={claimed ? "Chest, already opened" : `Chest with ${CHEST.xp} XP`} onClick={() => {
                  if (claimed) return setSaid("You have already emptied this chest.");
                  if (done < CHEST.after) { fx.wrong(); return setSaid(`This chest holds ${CHEST.xp} XP. It opens after ${CHEST.after} lessons.`); }
                  fx.chest();
                  setChest(true);
                  void claimReward(CHEST.id, CHEST.xp);
                }}>
                  <Icon name={claimed ? "chestOpen" : "chest"} size={24} className={claimed ? "" : done >= CHEST.after ? "eager" : "dim"} />
                </button>
              </li>
            ) : null}
          </ol>
        </div>
      </div>
      {open ? <p role="status" className={said ? "toast box box-paper" : "sr-only"}>{said}</p> : (
        <div className="toast box box-paper grid justify-items-center gap-2 text-center">
          <p>{world.tier - frontier > 1 ? `${world.tier - frontier} trials lead here. The next one waits` : "The way here leads through Vera's trial"} in {worldOf(frontier).name}.</p>
          <LinkButton tone="gold" small href={`/academy/boss/${worldOf(frontier).boss.id}`}>Take the trial</LinkButton>
        </div>
      )}
      <Sheet open={chest} onClose={() => setChest(false)} label="Chest" className="moment">
        <div className="box p-4 text-center">
          <div className="relative mx-auto grid w-fit place-items-center [--px:4px]"><i className="rays" /><Burst /><Icon name="chestOpen" size={24} className="arrive" /></div>
          <h2 className="mt-4 text-l">+{CHEST.xp} XP</h2>
          <p className="mt-1 text-soft">For your first {CHEST.after} lessons.</p>
          <Button tone="gold" className="mt-4 w-[calc(100%-2*var(--px))]" onClick={() => setChest(false)}>Onward</Button>
        </div>
      </Sheet>
    </div>
  );
}

const spot = ([x, y]: number[]) => ({ "--x": x, "--y": y }) as CSSProperties;
/** A stone or a gate with its name, on the side of the path that has more room. */
function Stop({ at, href, onLocked, picture, children }: { at: number[]; href?: string; onLocked: () => void; picture: ReactNode; children: ReactNode }) {
  const props = { className: "stop", "data-side": at[0] >= 144 ? "left" : "right", style: spot(at) };
  const inside = <><span className="relative">{picture}{href ? null : <Sign name="lock" label="Locked:" className="stop-lock" />}</span><span className="plate">{children}</span></>;
  return href ? <Link href={href} {...props} onClick={fx.tap}>{inside}</Link> : <button type="button" {...props} onClick={onLocked}>{inside}</button>;
}
const Traveller = ({ at, children }: { at: number[]; children: ReactNode }) => <span className="traveller" style={spot(at)}>{children}</span>;

/** Something in the air of each world: seeds, fireflies, leaves, snow. */
const Weather = ({ art }: { art: string }) => <span className="weather" data-art={art} aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 23 + 4) % 96}%`, animationDelay: `${-((i * 1.7) % 9)}s` }} />)}</span>;
