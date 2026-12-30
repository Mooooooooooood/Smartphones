import type { ReactNode } from "react";
import { Character, Icon, type Mood } from "./art";

/** A page with one thing to say: nothing here, not open yet, offline, broken. */
export default function Notice({ title, who = "pip", mood = "think", children, action }: { title: string; who?: string; mood?: Mood; children: ReactNode; action: ReactNode }) {
  return (
    <div className="notice">
      <Character who={who} mood={mood} />
      <h1 className="text-l">{title}</h1>
      <p className="text-soft">{children}</p>
      <div className="mt-2 grid w-full gap-2">{action}</div>
    </div>
  );
}

/** While the saved progress is being read. */
export function Waiting() {
  return <div className="notice waiting" role="status"><Icon name="hourglass" size={24} label="Loading" /></div>;
}
