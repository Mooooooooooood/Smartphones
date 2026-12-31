import type { ReactNode } from "react";
import { Character, Icon, scenery, type Mood } from "./art";

/** A page with one thing to say: nothing here, not open yet, offline, broken. Laid out like the choice of a rival; with the largest letters the words stand above the speaker. */
export default function Notice({ title, who = "pip", mood = "think", art = "world-meadow", children, action }: { title: string; who?: string; mood?: Mood; art?: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="page page-fill page-wide">
      <section {...scenery(art, "mt-3 flex max-h-none flex-wrap-reverse content-start items-start gap-4 px-2 pt-8 wide:pr-[calc(50%+16px)]")}>
        <Character who={who} mood={mood} />
        <div className="box box-paper bubble bubble-long mb-6 flex-1"><h1 className="text-m">{title}</h1><p>{children}</p></div>
      </section>
      <div className="mt-2 grid gap-2 wide:py-6 wide:pr-3">{action}</div>
    </div>
  );
}

/** While the saved progress is being read. */
export function Waiting() {
  return <div className="notice waiting" role="status"><Icon name="hourglass" size={24} label="Loading" /></div>;
}
