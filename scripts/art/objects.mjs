import { blend, box, cut, ellipsoid, lathe, sphere, stick, union } from "./sdf.mjs";
import { bake, canvas, dress, stamp } from "./lib.mjs";
import { INK, RAMPS } from "./palettes.mjs";

// Things the player collects, taps and looks at: one light, one outline, drawn in a box of 24 units around (0, 12).
const m = (ramp, shape) => ({ ramp, shape });
const spin = (f, a, px = 0, py = 12) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(px + c * (x - px) + s * (y - py), py - s * (x - px) + c * (y - py), z); };
const both = (f) => (x, y, z) => f(Math.abs(x), y, z);
/** A flat shape from an outline in the picture plane, `t` thick. */
const slab = (pts, t, round = 0.4) => (x, y, z) => { let d = Infinity, s = 1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, u = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = Math.min(d, (wx - ex * u) ** 2 + (wy - ey * u) ** 2); const a = y >= ay, b = y < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } const e = s * Math.sqrt(d) + round, h = Math.abs(z) - t + round; return Math.min(Math.max(e, h), 0) + Math.hypot(Math.max(e, 0), Math.max(h, 0)) - round; };
const ring = (R, r) => (x, y, z) => Math.hypot(Math.hypot(x, y - 12) - R, z) - r;
const disc = (R, t, y = 12, z0 = 0) => (x, yy, z) => { const e = Math.hypot(x, yy - y) - R + 0.5, h = Math.abs(z - z0) - t + 0.5; return Math.min(Math.max(e, h), 0) + Math.hypot(Math.max(e, 0), Math.max(h, 0)) - 0.5; };
const knob = (R, t, cx, cy) => (x, y, z) => Math.max(Math.hypot(x - cx, y - cy) - R, Math.abs(z) - t);
const starPts = (R, r, n = 5, y = 12) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, d = i % 2 ? r : R; return [Math.cos(a) * d, y + Math.sin(a) * d]; });
const shieldPts = (s = 1) => [[-8.6, 21], [-4, 20.4], [0, 22.4], [4, 20.4], [8.6, 21], [8.4, 11], [5, 5], [0, 1.6], [-5, 5], [-8.4, 11]].map(([x, y]) => [x * s, 12 + (y - 12) * s]);
const drop = (R, h, dy = 0, lean = 0) => blend(R * 0.7, ellipsoid(0, 7.4 + dy, 0, R, R * 0.94, R * 0.8), stick([0, 8 + dy, 0], [lean, h * 0.72 + dy, 0], R * 0.68, R * 0.42), stick([lean, h * 0.7 + dy, 0], [lean * 0.4, h + dy, 0], R * 0.4, 0.3));

export const OBJECTS = {
  coin: [m("gold", disc(9.6, 2.4)), m("gold", cut(disc(9.8, 3.1), disc(7.4, 4))), m("bronze", union(slab([[-3.8, 6.6], [3.8, 6.6], [3.4, 8.8], [1.6, 9.6], [1.4, 13], [-1.4, 13], [-1.6, 9.6], [-3.4, 8.8]], 3, 0.1), disc(2.7, 3, 14.8)))],
  flame: [m("coral", blend(1.8, drop(7.6, 22.4, 0, 1.6), stick([-4.6, 8, 0], [-5.4, 15.6, 0], 3.4, 0.5), stick([5, 8, 0], [6.4, 13.6, 0], 3, 0.4))), m("gold", (x, y, z) => drop(4.6, 13.2, -1.6, -0.6)(x, y, z - 5))],
  star: [m("gold", slab(starPts(10.8, 5.2), 2.6, 1.1))],
  home: [m("ivory", box(0, 7, 0, 7.4, 6, 5, 0.3)), m("coral", slab([[-11, 11.6], [0, 22.4], [11, 11.6], [9, 9.8], [0, 18.4], [-9, 9.8]], 5.6, 0.4)), m("coral", slab([[-9, 11], [0, 19.6], [9, 11]], 4.6, 0.2)), m("sky", union(box(0, 5, 5, 2.4, 4, 0.8, 0.2), disc(2.4, 0.8, 9, 5)))],
  book: [m("snow", box(0, 11.6, 0.4, 7.6, 9, 2.2, 0.2)), m("coral", box(-0.4, 12, 2.8, 8.6, 10, 0.9, 0.5)), m("coral", box(-0.4, 11.6, -2.4, 8.6, 10, 0.9, 0.5)), m("coral", stick([-8.6, 2.4, 0.2], [-8.6, 21.6, 0.2], 2.4)), m("gold", slab(starPts(4.4, 2, 5, 12.6), 1, 0.2).length ? (x, y, z) => slab(starPts(4.8, 2.2, 5, 12.6), 1, 0.2)(x - 0.6, y, z - 3.4) : null)],
  puzzle: [m("jade", cut(union(box(-2.4, 9, 0, 7.4, 7.4, 2.4, 0.3), knob(2.9, 2.4, -2.4, 18.6), knob(2.9, 2.4, 7.2, 9)), knob(2.6, 9, -8.2, 9)))],
  swords: [1, -1].flatMap((s) => { const t = (f) => spin((x, y, z) => f(x * s, y, z), s * 0.78); return [m("snow", t(slab([[-1.7, 9], [-1.7, 22.4], [0, 25], [1.7, 22.4], [1.7, 9]], 1.1 + (s > 0 ? 0.5 : 0), 0.3))), m("gold", t(box(0, 7.6, 0, 4.4, 1.2, 1.7, 0.4))), m("violet", t(stick([0, 6.6, 0], [0, 1.4, 0], 1.3))), m("gold", t(sphere(0, 0.4, 0, 1.9)))]; }),
  helmet: [m("sky", cut(union(sphere(0, 12, 0, 8.6), lathe([[8.6, 4], [8.6, 12]], 0.4)), box(0, 9.4, 10, 5.8, 1.5, 6, 0.3), box(0, 5.4, 10, 1.1, 5, 6, 0.2))), m("coal", sphere(0, 10, 0, 7)), m("gold", lathe([[9, 3.2], [9, 4.6]], 0.5)), m("coral", blend(1, stick([0, 20, 0], [0, 23, 0], 1.7, 2.4), stick([0, 22.6, 0], [5, 22.4, -1], 2.4, 1.2)))],
  bulb: [m("gold", blend(2, sphere(0, 14.4, 0, 7.6), lathe([[3.6, 6], [4.4, 9]], 0.4))), m("silver", lathe([[3.6, 1.6], [3.8, 6.4]], 0.5)), m("silver", lathe([[2, 0.4], [2.6, 1.6]], 0.4))],
  trophy: [m("gold", cut(lathe([[2, 9], [5.4, 11], [7.4, 15], [8, 22]], 0.5), lathe([[5.6, 18], [6.4, 26]], 0.1))), m("gold", cut(both((x, y, z) => Math.hypot(Math.hypot(x - 8, y - 17) - 3.6, z) - 1.1), box(0, 17, 0, 6.6, 9, 9, 0.1))), m("gold", lathe([[5, 3.6], [1.8, 5], [1.4, 9.4]], 0.4)), m("violet", box(0, 1.8, 0, 6, 2, 4.6, 0.3))],
  crown: [m("gold", cut(lathe([[8, 4], [9, 9]], 0.6), lathe([[6.4, 6], [7.4, 20]], 0.1))), ...[-1, -0.5, 0, 0.5, 1].map((u) => { const x = u * 8.6, z = Math.sqrt(Math.max(0, 74 - x * x)); return m("gold", stick([x, 8, z], [x * 1.12, 15 + (1 - Math.abs(u)) * 4, z], 2.2, 0.7)); }), ...[-1, 0, 1].map((u) => m(u ? "cyan" : "coral", sphere(u * 5.4, 6.6, u ? 7.2 : 9.2, 1.5)))],
  gem: [m("cyan", (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), f = r * Math.cos(((a + Math.PI / 6) % (Math.PI / 3) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); return Math.max(f * 0.72 + (10.8 - y) * -0.0 - 6.8 + Math.max(0, y - 15) * 0.9, -(y - 1.8) * 0.6 + f * 0.62, y - 20); })],
  shield: [m("silver", slab(shieldPts(), 2.4, 0.7)), m("sky", (x, y, z) => slab(shieldPts(0.72), 2, 0.6)(x, y, z - 1.6))],
  snowflake: [m("snow", union(...[0, 1, 2].flatMap((i) => { const a = (i * Math.PI) / 3, p = (r, t) => [Math.sin(a + t) * r, 12 + Math.cos(a + t) * r, 0]; return [stick(p(10.4, 0), p(-10.4, 0), 1.1), ...[1, -1].flatMap((s) => [stick(p(5.4, 0).map((v, k) => v * (k === 1 ? 1 : 1)), p(9, 0.36 * s), 0.9), stick(p(-5.4, 0), p(-9, 0.36 * s), 0.9)])]; })))],
  scroll: [m("sand", box(0, 12, 0, 6.6, 8.6, 1, 0.3)), m("sand", (x, y, z) => stick([-8, 21, 0], [8, 21, 0], 2.2)(x, y, z)), m("sand", stick([-8, 3, 0], [8, 3, 0], 2.2)), m("coral", disc(2.6, 1, 8.4, 1.4)), m("coal", union(box(0, 16, 1.2, 4.4, 0.55, 0.5, 0.1), box(-0.8, 13, 1.2, 3.6, 0.55, 0.5, 0.1)))],
  heart: [m("coral", both(blend(1, sphere(4.4, 15, 0, 5.4), stick([4, 13.6, 0], [0, 5, 0], 5, 1.4))))],
  hourglass: [m("gold", union(box(0, 2, 0, 7, 1.4, 4, 0.4), box(0, 22, 0, 7, 1.4, 4, 0.4))), m("snow", lathe([[5.2, 3.4], [4.8, 7], [1, 12], [4.8, 17], [5.2, 20.6]], 0.3)), m("coral", union((x, y, z) => lathe([[5.4, 3.4], [3.4, 6.4], [0.4, 9]], 0.2)(x, y, z - 1.2), (x, y, z) => lathe([[0.5, 12], [4, 15.6]], 0.2)(x, y, z - 1.4)))],
  bolt: [m("gold", slab([[2.6, 23], [-7.4, 10.4], [-1, 10.4], [-3.4, 1], [7.6, 13.8], [1.2, 13.8], [5.6, 23]], 2.2, 0.4))],
  lamp: [m("gold", lathe([[4.8, 3], [5.6, 5]], 0.4)), m("sun", lathe([[4.4, 5], [4.8, 10], [3.6, 15]], 0.4)), m("gold", lathe([[6, 14.6], [2, 18.6]], 0.4)), m("gold", (x, y, z) => ring(2.2, 0.8)(x, y - 8.6, z)), m("gold", union(...[-4.8, 0, 4.8].map((x) => box(x, 9.6, Math.sqrt(26 - x * x), 0.6, 5.2, 0.6, 0.1))))],
  arrow: [m("violet", slab([[-10, 9], [0, 9], [0, 4], [10.6, 12], [0, 20], [0, 15], [-10, 15]], 2.2, 0.8))],
  target: [m("coral", disc(10, 1.6)), m("snow", disc(7, 1.9)), m("coral", disc(4.2, 2.3)), m("gold", stick([1, 13, 3], [8.6, 20.6, 5], 0.9)), m("sky", slab([[7, 18], [7.6, 22], [11, 24], [10.6, 20.6], [11.6, 18.6]], 0.8, 0.2))],
  medal: [m("sky", both(slab([[1, 12], [6.6, 23], [10.4, 21], [5, 10]], 1, 0.2))), m("gold", disc(7, 1.8, 8)), m("gold", (x, y, z) => slab(starPts(4.4, 2, 5, 8), 1, 0.2)(x, y, z - 2))],
  chest: [m("sand", box(0, 5.6, 0, 9.6, 5, 6.4, 0.3)), m("sand", (x, y, z) => Math.max(Math.hypot((y - 10.6) * 1.05, z) - 6.6, Math.abs(x) - 9.6, 10.4 - y)), m("gold", union(...[-7.6, 7.6].map((x) => (X, y, z) => Math.max(Math.hypot((Math.max(y, 10.6) - 10.6) * 1.05, z) - 7.2, Math.abs(X - x) - 1.2, 0.2 - y)))), m("gold", box(0, 10.2, 0, 10, 0.9, 6.9, 0.2)), m("gold", box(0, 9.4, 7, 2.2, 2.8, 0.9, 0.3)), m("coal", box(0, 9, 8, 0.7, 1.2, 0.4, 0.1))],
  chestOpen: [m("sand", cut(box(0, 5.6, 0, 9.6, 5, 6.4, 0.3), box(0, 11, 0, 8.2, 3.6, 5, 0.1))), m("gold", union(...[-7.6, 7.6].map((x) => box(x, 5.4, 0.4, 1.2, 5.4, 6.7, 0.2)), box(0, 7.6, 7, 2, 2.2, 0.9, 0.3))), m("sun", union(...[[-5, 10.8, 0], [0, 12.2, -1], [4.6, 11, 1], [-2, 11.2, 3], [2.4, 10.8, 4], [6, 10.2, -1], [-6, 10, 2]].map(([x, y, z]) => sphere(x, y, z, 2.4)))), m("bark", (x, y, z) => Math.max(Math.hypot((y - 14) * 1, (z + 8) * 1) - 7.4, Math.abs(x) - 9.4, 13 - y, z + 7.4)), m("gold", union(...[-7.6, 7.6].map((x) => (X, y, z) => Math.max(Math.hypot(y - 14, z + 8) - 8, Math.abs(X - x) - 1.2, 13 - y, z + 7))))],
  key: [m("gold", union((x, y, z) => ring(4.6, 1.7)(x, y - 5, z), stick([0, 12, 0], [0, 1.6, 0], 1.6), box(2.4, 2.4, 0, 2.6, 1.1, 1.2, 0.2), box(2, 6, 0, 2, 1.1, 1.2, 0.2)))].map((p) => ({ ...p, shape: spin(p.shape, -0.5) })),
};
OBJECTS.book = OBJECTS.book.filter((p) => p.shape);
/** A capsule: a coloured cup under a clear dome, held by a gold ring. The rarer the prize, the rarer the cup. */
export const capsule = (ramp) => [m(ramp, (x, y, z) => Math.max(ellipsoid(0, 11, 0, 8.6, 9.6, 8.6)(x, y, z), y - 9.6)), m("glass", (x, y, z) => Math.max(ellipsoid(0, 11, 0, 8.2, 11.2, 8.2)(x, y, z), 10.6 - y)), m("gold", lathe([[8.8, 9.4], [8.8, 10.8]], 0.4))];
OBJECTS.capsule = capsule("violet");
/** The capsule machine, in a box of 40 units: a glass globe full of capsules on a painted stand. */
export const MACHINE = [
  m("coral", lathe([[13, 0.6], [13, 2.4], [11, 3.6], [10.4, 17], [12, 18.6]], 0.6)), m("gold", lathe([[13.4, 2], [13.4, 3]], 0.5)), m("gold", lathe([[12.6, 18], [12.6, 20]], 0.6)),
  m("coal", union(box(0, 5.8, 10, 4.6, 3, 2.4, 0.5))), m("gold", (x, y, z) => disc(3.4, 1.2, 13, 11)(x, y, z)), m("bronze", box(0, 13, 12.4, 0.8, 3.2, 0.6, 0.2)), m("gold", box(7.4, 13.4, 8, 1.4, 2.2, 1.6, 0.3)),
  ...[["violet", -6, 24, 6], ["cyan", 1, 23.4, 9.4], ["gold", 7, 24.4, 5.4], ["jade", -2.4, 28.6, 8], ["coral", 4.6, 29, 7], ["snow", -8, 29.4, 2.6], ["lilac", 9, 29.6, 0.4], ["gold", -4.8, 33.4, 5.4], ["violet", 2, 34, 5.6], ["cyan", -8.4, 24.8, -1]].map(([ramp, x, y, z]) => m(ramp, sphere(x, y, z, 3.1))),
  m("night", sphere(0, 29.4, -4, 10.6)), m("glass", (x, y, z) => Math.max(Math.abs(sphere(0, 29.4, 0, 12.2)(x, y, z)) - 0.7, Math.min(Math.abs(Math.hypot(x, y - 29.4) - 11.4) - 0.8, Math.max(Math.hypot(x + 6.2, y - 34.6) - 1.9, 0)))),
  m("gold", union(lathe([[6, 41], [6.6, 43]], 0.5), sphere(0, 46, 0, 2.4))), m("coral", lathe([[5.6, 42.8], [2, 45]], 0.5)),
];

const CUTS = [0.2, 0.36, 0.5, 0.66, 0.84];
/** One object as a picture of size × size art pixels, outline included; with `looks` one picture for each, in other colours. */
export function draw(parts, size, { turn = 0, tilt = 12, line = INK.soft, dx = 0, looks } = {}) {
  const names = [...new Set(parts.map((p) => p.ramp))], scale = (size - 2.4) / 24;
  const cells = bake(parts.map((p) => ({ material: names.indexOf(p.ramp), shape: p.shape })), { w: size, h: size, foot: (size - 24 * scale) / 2 + 0.2 - scale * 12 * (1 - Math.cos((tilt * Math.PI) / 180)) * 0, tilt, turn, scale, ss: size < 20 ? 5 : 4, light: [-0.55, 0.68, 0.7], glint: 0.55, cx: size / 2 + dx }, CUTS);
  const paint = (look) => dress(cells, names.map((n) => RAMPS[look[n] ?? n]), line);
  return looks ? looks.map(paint) : paint({});
}
/** Shapes whose detail is lost in the small sizes, drawn by hand: outline, shade, body, light. */
const PUZZLE = `
......kkkk......
.....kllbbk.....
.....klbbbk.....
......kbbk......
.kkkkkkbbkkkkk..
.kllllbbbbbbsk..
.klbbbbbbbbbbkk.
.kkkbbbbbbbbbbbk
....kbbbbbbbbbbk
....kbbbbbbbbbsk
.kkkbbbbbbbbbkk.
.klbbbbbbbbbsk..
.klbbbbbbbbbsk..
.klbbbbbbbbbsk..
.kbssssssssssk..
.kkkkkkkkkkkkk..`.trim().split("\n").map((r) => [...r].map((c) => ({ k: INK.soft, s: RAMPS.jade[2], b: RAMPS.jade[3], l: RAMPS.jade[4] })[c] ?? null));
export const picture = (name, size) => (name === "puzzle" && size === 16 ? PUZZLE : draw(OBJECTS[name], size, name === "book" ? { turn: -0.35 } : {}));
export function sheet(items, size) { const g = canvas(items.length * size, size); items.forEach((o, i) => stamp(g, o, i * size, 0)); return g; }
/** A stone to stand on, seen from above: locked, open or done; and the gate of a trial, shut or open. */
export const stone = (ramp) => draw([m(ramp, lathe([[9.6, 2], [10.8, 4], [10.8, 9.4], [10, 11]], 0.5)), m("ink", (x, y, z) => Math.hypot(Math.hypot(x, z) - 7.4, (y - 11.3) * 1.4) - 0.75), m(ramp, lathe([[6.2, 11], [6, 11.9]], 0.3))].map((p) => ({ ...p, shape: (x, y, z) => p.shape(x, y - 4, z) })), 36, { tilt: 38 }).filter((r) => r.some(Boolean));
export const gate = (wall, door) => draw([m(wall, union(box(0, 7, 0, 9.6, 6.6, 3, 0.2), ...[-9, 9].map((x) => lathe([[3.4, 0.4], [3, 16], [3.8, 17.4], [3.8, 19]], 0.2, x, 0)))), m(door, union(box(0, 4.6, 3, 4, 4.4, 0.5, 0.1), (x, y, z) => disc(4, 0.5, 9, 3)(x, y, z))), m("coral", union(...[-9, 9].map((x) => lathe([[4.2, 18.8], [0.2, 24]], 0.2, x, 0)))), m("gold", box(0, 14, 0.4, 10, 0.8, 3.2, 0.1))], 48, { tilt: 14 });
