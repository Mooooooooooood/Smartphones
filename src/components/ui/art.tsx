import type { CSSProperties, ReactNode } from "react";
import atlas from "@/art/atlas.json";

/** Pictures come from the sheets in src/art; src/art/atlas.json knows what stands where. */
export type Mood = "idle" | "blink" | "happy" | "think" | "sad" | "shock" | "smug";
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type SignName = keyof typeof atlas.glyphs;

interface SpriteProps {
  sheet: string;
  x?: number;
  y?: number;
  w: number;
  h: number;
  className?: string;
  /** Only for pictures that say something the words around them don't. */
  label?: string;
}
/** A window of w × h art pixels on a sheet. */
export function Sprite({ sheet, x = 0, y = 0, w, h, className = "", label }: SpriteProps) {
  return <span className={`sprite a-${sheet} ${className}`} style={{ "--x": x, "--y": y, "--w": w, "--h": h } as CSSProperties} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}

/** A landscape as a backdrop. Its foreground stays in view when there is little room. */
export const scenery = (art: string, className = "") => ({
  className: `scenery a-${art} ${className}`,
  style: { "--tall": (atlas.worlds as Record<string, { height: number }>)[art.replace("world-", "")]?.height ?? atlas.stage } as CSSProperties,
});

/** A small object in colour: 12 beside text, 16 in bars and buttons, 24 for rewards. */
export function Icon({ name, size = 16, className, label }: { name: string; size?: 12 | 16 | 24; className?: string; label?: string }) {
  return <Sprite sheet={`objects-${size}`} x={atlas.objects.indexOf(name) * size} w={size} h={size} className={className} label={label} />;
}

/** A picture and its number, which VoiceOver reads as one: "25 coins". */
export const Count = ({ icon, size = 12, what, className = "gap-1", children }: { icon: string; size?: 12 | 16; what: string; className?: string; children: ReactNode }) => (
  <span role="img" aria-label={what} className={`flex items-center ${className}`}><Icon name={icon} size={size} />{children}</span>
);

/** What opens a capsule, among the other gains. */
export const Token = () => <Count icon="token" size={16} what="+1 token">+1</Count>;

/** The same in a box of its own, for a row of figures. */
export const Tile = ({ icon, value, more = "", what }: { icon: string; value: string; more?: string; what: string }) => (
  <li className="box p-2">
    <div role="img" aria-label={`${value}${more} ${what}`} className="grid justify-items-center gap-1">
      <Icon name={icon} /><span className="text-m font-m">{value}<small className="text-s font-s text-soft">{more}</small></span><span className="text-soft">{what}</span>
    </div>
  </li>
);

/** A sign in the colour of the text. */
export function Sign({ name, className = "", label }: { name: SignName; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className={`sign ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <path d={atlas.glyphs[name]} />
    </svg>
  );
}

/** Rows 0–40 breathe, the legs stand still. The idle face blinks. */
interface FigureProps { mood?: Mood; className?: string; style?: CSSProperties; label?: string }
function Figure({ sheet, row, mood = "idle", className = "", style, label }: FigureProps & { sheet: string; row: number }) {
  const x = atlas.moods.indexOf(mood) * 48;
  const y = row * 60;
  return (
    <span className={`figure ${className}`} style={style} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <Sprite sheet={sheet} x={x} y={y + 40} w={48} h={20} className="legs" />
      <span className="body absolute">
        <Sprite sheet={sheet} x={x} y={y} w={48} h={41} />
        {mood === "idle" ? <span className="eyes"><Sprite sheet={sheet} x={48} y={y} w={48} h={41} /></span> : null}
      </span>
    </span>
  );
}
export function Character({ who, ...rest }: FigureProps & { who: string }) {
  return <Figure sheet="cast" row={atlas.cast.indexOf(who)} {...rest} />;
}
export function Hero({ form, color, ...rest }: FigureProps & { form: Kind; color: string }) {
  return <Figure sheet={`hero-${color}`} row={atlas.forms.indexOf(form)} {...rest} />;
}
/** The face alone, 24 × 24. */
export function Face({ sheet, row, mood = "idle", className }: { sheet: string; row: number; mood?: Mood; className?: string }) {
  return <Sprite sheet={sheet} x={atlas.moods.indexOf(mood) * 48 + 12} y={row * 60 + 18} w={24} h={24} className={className} />;
}

/** What stands on the map for a lesson, camp to tower; `big` for its own screen. The windows are dark when it waits for a visit. */
export function Building({ world, stage, dark, big }: { world: number; stage: number; dark?: boolean; big?: boolean }) {
  const size = big ? 96 : 48;
  return <Sprite sheet={big ? "homes-big" : "homes"} x={((stage - 1) * 2 + (dark ? 1 : 0)) * size} y={world * size} w={size} h={size} />;
}

export function PieceSprite({ kind, side, set = "classic", className }: { kind: Kind; side: "w" | "b"; set?: string; className?: string }) {
  return <Sprite sheet={`pieces-${set}`} x={"pnbrqk".indexOf(kind) * 24} y={side === "w" ? 0 : 64} w={24} h={32} className={className} />;
}
/** A friend out of a capsule. It blinks, and hops now and then. */
export function Friend({ who }: { who: string }) {
  const x = atlas.friends.indexOf(who) * 36;
  return <span className="friend" aria-hidden><Sprite sheet="friends" x={x} w={36} h={36} /><span className="eyes"><Sprite sheet="friends" x={x} y={36} w={36} h={36} /></span></span>;
}
export function Crest({ tier, className }: { tier: number; className?: string }) {
  return <Sprite sheet="crests" x={tier * 40} w={40} h={40} className={className} />;
}
