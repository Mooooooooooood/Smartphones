"use client";

import { useEffect, useState } from "react";
import { loadPuzzles, PUZZLE_THEMES, THEME_LABELS, type PuzzleBook } from "@/content/puzzles";
import { DAILY_PUZZLE_BONUS, useDailyPuzzleDone } from "@/domain/training/dailyPuzzle";
import { ratingTier } from "@/domain/training/ladder";
import { dueIds, nextDue } from "@/domain/training/srs";
import { useProfileStore } from "@/state/profileStore";
import { Character, Crest, Icon, scenery, Sign } from "@/components/ui/art";
import { TopBar } from "@/components/ui/bars";
import { LinkButton, Meter, Row } from "@/components/ui/controls";

/** The player's crest, their puzzle rating and what is missing to the next crest. */
export function Standing({ change = 0 }: { change?: number }) {
  const rating = useProfileStore((s) => s.puzzleRating);
  const tier = ratingTier(rating);
  return (
    <section className="box flex items-center gap-3 p-3 big:flex-col big:items-stretch" aria-label="Your puzzle rating">
      <span className="big:self-center"><Crest tier={tier.index} /></span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between text-m font-m"><span>{tier.title}</span><span>{rating}{change ? <span className={change > 0 ? "text-good" : "text-soft"}> ({change > 0 ? "+" : ""}{change})</span> : null}</span></p>
        <Meter value={tier.progress} className="my-1" />
        <p className="text-soft">{tier.nextTitle ? `${tier.toNext} points to ${tier.nextTitle}` : "Nobody stands higher."}</p>
      </div>
    </section>
  );
}

/** When the next missed puzzle comes back: "tomorrow", "on Friday", "on 14 February". Nothing when none is waiting. */
export function useNextDue(): string | null {
  const at = nextDue(useProfileStore((s) => s.cards));
  if (!at) return null;
  const days = Math.round((at - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  return days < 2 ? "tomorrow" : `on ${new Date(at).toLocaleDateString("en-GB", days < 7 ? { weekday: "long" } : { day: "numeric", month: "long" })}`;
}

/** Where the player stands, and the ways to go on: at their level, today's puzzle, old mistakes, one idea at a time. */
export default function PuzzleHub() {
  const { solvedPuzzleIds, attemptedPuzzleIds, cards } = useProfileStore();
  const solvedToday = useDailyPuzzleDone();
  const [book, setBook] = useState<PuzzleBook | null>(null);
  useEffect(() => { void loadPuzzles().then(setBook); }, []);
  const due = book ? dueIds(cards, attemptedPuzzleIds, solvedPuzzleIds).filter(book.find).length : 0;
  const next = useNextDue();
  return (
    <div className="page page-wide">
      <TopBar />
      <h1 className="sr-only">Puzzles</h1>
      <div>
        <section {...scenery("world-autumn", "mt-3 flex items-end gap-4 px-2 pt-6")}>
          <Character who="gallop" mood={solvedToday ? "happy" : "idle"} />
          <p className="box box-paper bubble bubble-long mb-6 flex-1">One position, one way to win it. The better you get, the harder I pick.</p>
        </section>
        <Standing />
        <LinkButton tone="gold" href="/puzzles?climb=1" className="mt-2 !min-h-16 flex-col !gap-0">Climb<span className="text-s font-s">Ten puzzles at your level</span></LinkButton>
      </div>
      <div>
        <ul className="mt-4 grid gap-1 wide:mt-3">
          <li>
            <Row href="/puzzles?daily=1" picture={<Icon name="star" size={24} />} title="Puzzle of the day" right={solvedToday ? <span className="flex items-center gap-1 text-good"><Sign name="check" />Solved</span> : <span className="flex items-center gap-1"><Icon name="coin" size={12} label="Coins" />{DAILY_PUZZLE_BONUS}</span>}>
              {solvedToday ? "A new one comes tomorrow." : "A new one every day"}
            </Row>
          </li>
          <li>
            <Row href={due ? "/puzzles?review=1" : undefined} picture={<Icon name="hourglass" size={24} />} title="Your mistakes" right={due ? <span className="text-gold">{due} waiting</span> : undefined}>
              {due ? "This time you will see it." : next ? `The next one comes back ${next}.` : "What you miss comes back here."}
            </Row>
          </li>
        </ul>
        <h2 className="mt-5 text-m">One idea at a time</h2>
        <ul className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(min(100%,7em),1fr))] gap-1">
          {PUZZLE_THEMES.map((t) => {
            const all = book?.puzzles.filter((p) => p.theme === t);
            const solved = all?.filter((p) => solvedPuzzleIds[p.id]).length;
            return (
              <li key={t} className="grid">
                <LinkButton small href={`/puzzles?theme=${t}`} className="flex-col !items-start !gap-0 text-left">
                  {THEME_LABELS[t]}
                  <span className="text-soft">{all ? `${solved} solved` : "…"}</span>
                </LinkButton>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
