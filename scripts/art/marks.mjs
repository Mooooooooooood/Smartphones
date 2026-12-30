// What the board says about a square, as shapes: nobody has to tell colours apart.
import { canvas, stamp } from "./lib.mjs";

const N = 24, INK = "#1a1030", CREAM = "#fff6e0", GOLD = "#ffd25a", CORAL = "#ff8a72";
/** A bright shape with a dark line around it, readable on every square. */
const shape = (n, inside, colour) => { const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && inside(x, y), g = canvas(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g[y][x] = on(x, y) ? colour : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? INK : null; return g; };
/** Distance to the nearest edge, and the place along that edge. */
const rim = (x, y) => { const a = Math.min(x, N - 1 - x), b = Math.min(y, N - 1 - y); return { edge: Math.min(a, b), far: Math.max(a, b), along: a < b ? y : x }; };
const frame = (thick, keep = () => true) => (x, y) => { const r = rim(x, y); return r.edge >= 1 && r.edge <= thick && keep(r); };
const box = (r, hole) => (x, y) => { const d = Math.max(Math.abs(x - 11.5), Math.abs(y - 11.5)); return d < r && d > hole; };

export const MARKS = {
  from: shape(N, box(5, 3), CREAM),
  to: shape(N, frame(2, (r) => r.far <= 6), CREAM),
  selected: shape(N, frame(2), "#ffffff"),
  target: shape(N, (x, y) => Math.max(Math.abs(x - 11.5), Math.abs(y - 11.5)) < 4 && Math.abs(x - 11.5) + Math.abs(y - 11.5) < 6, CREAM),
  capture: shape(N, (x, y) => { const r = rim(x, y); return r.edge >= 1 && r.edge + r.far <= 8; }, CORAL),
  check: shape(N, (x, y) => { const r = rim(x, y); return r.edge >= 1 && r.edge <= 1 + [0, 0, 0, 1, 2, 1, 0, 0][(r.along + 4) % 8]; }, "#ffffff"),
  hint: shape(N, frame(2, (r) => (r.along + 2) % 7 < 5), GOLD),
  ring: shape(N, (x, y) => { const d = Math.hypot(x - 11.5, y - 11.5); return d < 9 && d > 6.4; }, GOLD),
  show: shape(N, frame(1), CREAM),
};
/** Right and wrong stand on the corner of a square, above the pieces: a round tick, a square cross. */
const badge = (round, colour, sign) => { const n = 13, g = canvas(n, n), rows = sign.split("/"); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = round ? Math.hypot(x - 6, y - 6) : Math.max(Math.abs(x - 6), Math.abs(y - 6)); g[y][x] = d < (round ? 5.6 : 5.1) ? colour : d < (round ? 6.6 : 6.1) ? INK : null; } stamp(g, rows.map((r) => [...r].map((c) => (c === "x" ? "#ffffff" : null))), 3, 3); return g; };
export const BADGES = {
  good: badge(true, "#1d7a4c", "......./......x/.....xx/x...xx./xx.xx../.xxx.../..x...."),
  bad: badge(false, "#b3243c", "xx...xx/xxx.xxx/.xxxxx./..xxx../.xxxxx./xxx.xxx/xx...xx"),
};
