"use client";

import atlas from "@/art/atlas.json";
import { CAST } from "@/content/guides";
import { OPENINGS, variationCount } from "@/content/openings";
import { useLearnedOpenings } from "@/lib/openingProgress";
import { useOpeningReviewCards, dueOpeningIds } from "@/lib/openingReview";
import { Character, Face, scenery, Sign } from "@/components/ui/art";
import { TopBar } from "@/components/ui/bars";
import { LinkButton, Row } from "@/components/ui/controls";
import { AcademyTabs } from "@/features/academy/AcademyScreen";

export default function OpeningsList() {
  const learned = useLearnedOpenings();
  const cards = useOpeningReviewCards();
  const due = dueOpeningIds(learned, cards);
  const next = OPENINGS.find((o) => due.includes(o.id)) ?? OPENINGS.find((o) => !learned[o.id]);
  return (
    <div className="page page-wide">
      <TopBar />
      <AcademyTabs />
      <h1 className="sr-only">Openings</h1>
      <div>
        <section {...scenery("world-forest", "mt-4 flex items-end gap-4 px-2 pt-10")}>
          <Character who="gallop" mood={next ? "idle" : "happy"} />
          <p className="box box-paper bubble bubble-long mb-6 flex-1">{!next ? "You know them all, and none has faded. I'll call you when one needs another look." : due.length ? `${next.name} is starting to fade. Play it once more and it stays.` : "The first moves decide what kind of game you get. I play the replies, you learn the plan."}</p>
        </section>
        {next ? <LinkButton tone="gold" href={`/openings/${next.id}`} className="mt-1">{learned[next.id] ? "Refresh" : "Learn"}: {next.name}</LinkButton> : null}
      </div>
      <ul className="mt-4 grid gap-1">
        {OPENINGS.map((o) => {
          const lines = variationCount(o);
          return (
            <li key={o.id}>
              <Row
                href={`/openings/${o.id}`}
                picture={<Face sheet="cast" row={atlas.cast.indexOf(CAST[o.guide])} />}
                title={o.name}
                right={due.includes(o.id) ? <span className="flex items-center gap-1 text-gold"><Sign name="again" />Fading</span> : learned[o.id] ? <span className="flex items-center gap-1 text-good"><Sign name="check" />Learned</span> : undefined}
              >
                You play {o.side === "white" ? "White" : "Black"}{lines > 1 ? `, ${lines} ways to go on` : ""}
              </Row>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
