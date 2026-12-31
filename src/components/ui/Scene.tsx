import type { CSSProperties } from "react";
import atlas from "@/art/atlas.json";
import { friend, sky } from "@/lib/choices";
import { Character, Friend, Hero, Sprite, type Kind, type Mood } from "./art";

const at = (x: number, y: number, more = {}) => ({ "--x": x, "--y": y, ...more }) as CSSProperties;
const { hero, lamp, flags, water } = atlas.home;

/** The lake at the player's own hour: clouds drift, flags and water move, stars and fireflies come out in the dark. */
export default function Scene({ form, color, mood, pip }: { form: Kind; color: string; mood?: Mood; pip?: Mood }) {
  const [guest, above] = [friend.useValue(), sky.useValue()];
  return (
    <div className="home-view" aria-hidden>
      <i className="home-sky" />
      {[[118, 22], [150, 74], [176, 40], [214, 18], [236, 66], [262, 30], [287, 92]].map(([x, y], i) => <i key={x} className="star" style={at(x, y, { animationDelay: `${i * -1.7}s` })} />)}
      {[[40, 62, 190], [150, 34, 260], [262, 86, 220], [330, 50, 300]].map(([x, y, s], i) => <i key={x} className="cloud a-clouds" style={at(x, y, { "--i": i, animationDuration: `${s}s`, animationDelay: `${(-s * (x + 60)) / 460}s` })} />)}
      <i className="home-back" />
      <i className="home-flags a-flags" style={at(flags[0], flags[1])} />
      <i className="home-water" style={{ top: `calc(${water[0]} * var(--px))`, height: `calc(${water[1]} * var(--px))` }} />
      <i className="home-shore">{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} />)}</i>
      {above ? <i className="hovers"><Sprite sheet="skies" x={atlas.skies.indexOf(above) * 96} w={96} h={56} /></i> : null}
      <i className="glow" style={at(lamp[0], lamp[1])} />
      <Character who="pip" mood={pip} className="stands" style={at(hero[0] + 28, hero[1] - 58)} />
      <Hero form={form} color={color} mood={mood} className="stands" style={at(hero[0] - 24, hero[1] - 55)} />
      {guest ? <span style={at(160, 235)}><Friend who={guest} /></span> : null}
      {[[116, 250], [142, 286], [180, 276], [226, 258], [246, 290], [280, 246]].map(([x, y], i) => <i key={x} className="firefly" style={at(x, y, { animationDuration: `${6 + (i % 3) * 1.6}s`, animationDelay: `${i * -2.3}s` })} />)}
    </div>
  );
}
