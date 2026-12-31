import { blend, box, cut, ellipsoid, lathe, sphere, stick, union } from "./sdf.mjs";
import { bake, canvas, dress, mix, stamp } from "./lib.mjs";
import { INK, RAMPS } from "./palettes.mjs";

export const CELL = [48, 60];
/** A shape turned by `a` radians in the picture plane around (px, py). */
const turn = (f, a, px, py) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(px + c * (x - px) + s * (y - py), py - s * (x - px) + c * (y - py), z); };
const both = (f) => (x, y, z) => f(Math.abs(x), y, z);
// materials: 0 body, 1 trim, 2 cloth, 3 extra, 4 metal
const base = (R) => [
  { material: 0, shape: lathe([[R, 0.6], [R, 3.2], [R - 1.6, 4.6]], 0.6) },
  { material: 1, shape: lathe([[R - 2.0, 4.8], [R - 2.0, 6.0]], 0.6) },
];
const robe = (R, y1, r1) => ({ material: 0, shape: lathe([[R - 2.6, 6], [R - 4.6, 9.6], [r1, y1]], 0.6) });
const scarf = (y, r, t = 1.9) => ({ material: 2, shape: (x, yy, z) => Math.hypot(Math.hypot(x, z) - r, (yy - y) * 0.85) - t });
const hands = (y, x = 13.4, z = 4.5, r = 2.7) => ({ material: 0, shape: both(sphere(x, y, z, r)) });
const spikes = (n, r, y, h, w, m, half = false) => Array.from({ length: n }, (_, i) => { const a = half ? Math.PI * (i / (n - 1)) : (i / n) * 2 * Math.PI + Math.PI / 2; const x = Math.cos(a) * r, z = Math.sin(a) * r; return { material: m, shape: stick([x * 0.94, y, z * 0.94], [x * 1.04, y + h, z * 1.04], w, w * 0.45) }; });
export const at = (parts, a, px, py) => parts.map((p) => ({ ...p, shape: turn(p.shape, a, px, py) }));

const cape = (R) => ({ material: 2, shape: cut(lathe([[R + 2.4, 1.6], [R - 0.4, 10], [6.8, 18.4]], 0.7), box(0, 10, 15.4, 40, 30, 14, 0.1)) });
export const crown = (y, r, n, h) => [{ material: 1, shape: cut(lathe([[r - 1.6, y], [r, y + 4.4]], 0.5), lathe([[r - 2.8, y + 1.4], [r - 1.2, y + 8]], 0.1)) }, ...spikes(n, r, y + 4, h, 1.8, 1), ...Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (i / 4); return { material: 4, shape: sphere(Math.cos(a) * r * 1.05, y + 4 + h, Math.sin(a) * r * 1.05, 1.5) }; })];

const CAST = {
  pip: { parts: [...base(12.4), robe(12.4, 16, 5.6), scarf(18.2, 6.2, 2.1),
    { material: 2, shape: stick([5.4, 17, 6.4], [8.2, 10.6, 8.6], 1.9, 2.3) },
    { material: 0, shape: sphere(0, 29.2, 0, 11.4) }, hands(13.4),
    // a paper crown, worn a little askew
    ...at([{ material: 1, shape: cut(lathe([[7.4, 38.2], [7.8, 42.4]], 0.4), lathe([[6.2, 39.6], [6.4, 46]], 0.1)) }, ...spikes(7, 7.4, 41.6, 4.2, 1.9, 1)], -0.2, 0, 34)] },
  bramble: { parts: [...base(14),
    { material: 0, shape: lathe([[11, 6], [9.4, 10], [9.2, 27], [10.6, 30]], 0.6) },
    { material: 3, shape: (x, y, z) => Math.hypot(Math.hypot(x, z) - 11.2, y - 31 + Math.sin(Math.atan2(z, x) * 7) * 0.7) - 1.5 },
    { material: 0, shape: cut(lathe([[11.6, 31.6], [12, 40.4]], 0.5), lathe([[8.4, 35], [8.6, 48]], 0.1), ...[0, 1, 2].map((i) => box(0, 41, 0, 2.0, 4.2, 20, 0.1, (i * Math.PI) / 3 + Math.PI / 6))) },
    hands(14.6, 13.6, 4.5, 3),
    // ivy
    ...[[-8.6, 26, 5.4], [-9.4, 22.4, 3.2], [-8, 18.6, 5.6], [-9.2, 14.6, 4], [8.8, 27.6, 5], [9.4, 24.4, 3.4]].map(([x, y, z]) => ({ material: 3, shape: ellipsoid(x, y, z, 2.0, 1.6, 1.4) })),
    { material: 2, shape: union(sphere(-7.4, 42.6, 8, 1.5), sphere(-9.8, 42.4, 7, 1.3), sphere(-8.6, 44.2, 7.6, 1.4)) }] },
  gallop: { parts: [...base(13),
    { material: 0, shape: blend(2.6, stick([1.6, 8, 0], [4, 20, 0], 9.0, 7.6), stick([4, 20, 0], [1.4, 33, 0], 7.6, 7.2), stick([0.4, 33, 0], [-9.6, 25.6, 0], 7.0, 4.8), ellipsoid(-1.6, 29, 0, 6.6, 6.4, 5.8), sphere(-10.8, 24.8, 0, 4.9)) },
    { material: 0, shape: union(stick([1.6, 38, 3.2], [3.2, 45, 4.2], 2.7, 0.9), stick([3.6, 38, -3.4], [5.6, 44.6, -4.2], 2.7, 0.9)) },
    { material: 1, shape: union(...[[4.6, 41.4, 3.9], [8.4, 38, 3.9], [11, 33, 3.7], [12.2, 27.6, 3.5], [12.4, 22, 3.3], [11.6, 16.6, 3]].map(([x, y, r]) => sphere(x, y, 0, r))) },
    { material: 1, shape: union(sphere(-0.6, 40.4, 3.4, 2.7), sphere(-3.4, 38.4, 4, 2.1)) },
    scarf(12.6, 9.4, 2.0)] },
  bea: { parts: [...base(12.6), robe(12.6, 16, 5.8), scarf(17.8, 6.6, 1.8),
    { material: 0, shape: sphere(0, 28, 0, 10.6) },
    { material: 2, shape: cut(blend(2, lathe([[11.2, 29], [10.8, 33], [7.6, 40], [3.2, 45]], 0.6), sphere(0, 45, 0, 2.4)), lathe([[9.6, 20], [9.6, 32.4]], 0.1), box(0, 26, 14, 9.6, 7.4, 9, 0.5), turn(box(6.4, 41, 6, 1.1, 6.6, 12, 0.1), 0.5, 6.4, 41)) },
    { material: 1, shape: lathe([[11.6, 32.6], [11.4, 34.6]], 0.5) },
    { material: 1, shape: sphere(0, 48.4, 0, 2.0) }, hands(13.6)] },
  vera: { parts: [...base(13.4), robe(13.4, 16.4, 5.2), { material: 1, shape: lathe([[8, 16.6], [8.6, 17.6]], 0.7) },
    { material: 0, shape: ellipsoid(0, 28, 0, 10.6, 10.4, 10) },
    { material: 2, shape: cut(ellipsoid(0, 29.6, -1.6, 12.4, 12, 11.4), box(0, 24, 12, 9.2, 9.4, 10, 1)) },
    { material: 2, shape: both(stick([10.6, 27, 1], [11.6, 18.4, 3], 3.4, 2.2)) },
    { material: 1, shape: cut(lathe([[7.6, 38], [9.6, 42.6]], 0.5), lathe([[6.4, 39.4], [8.4, 46]], 0.1)) },
    ...spikes(8, 9.6, 42, 4.6, 1.7, 1), ...Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (i / 4); return { material: 4, shape: sphere(Math.cos(a) * 10.2, 47.4, Math.sin(a) * 10.2, 1.5) }; }),
    hands(13.8)] },
  cassius: { parts: [...base(14), robe(14, 16.4, 6.6), { material: 2, shape: lathe([[11.6, 8], [10.2, 13], [8.6, 17.4]], 1.1) },
    { material: 0, shape: sphere(0, 28, 0, 10.6) },
    { material: 3, shape: blend(1.6, ellipsoid(0, 20, 6.4, 8.4, 6.2, 5.6), ellipsoid(0, 14.6, 8.4, 5, 5.4, 3.8)) },
    { material: 3, shape: both(ellipsoid(4, 24.6, 10, 4.4, 1.9, 2.2)) },
    { material: 1, shape: cut(lathe([[9.4, 36.4], [10.4, 41]], 0.6), lathe([[8.4, 38], [8.8, 46]], 0.1)) },
    ...spikes(8, 10, 40, 3.6, 2.1, 1), { material: 2, shape: ellipsoid(0, 41.4, 0, 8.6, 5, 8.6) },
    { material: 1, shape: union(box(0, 49.6, 0, 1.5, 4, 1.4, 0.2), box(0, 50.4, 0, 3.6, 1.4, 1.4, 0.2)) }, hands(14)] },
  vex: { parts: [...base(13.4), robe(13.4, 16.4, 5.0), { material: 2, shape: cut(lathe([[13, 14], [9.6, 21.6], [12.8, 27.6]], 0.7), lathe([[11.4, 12.6], [8, 21.6], [11.8, 30]], 0.1), box(0, 20, 14, 7.6, 14, 14, 0.2)) },
    { material: 0, shape: ellipsoid(0, 28.6, 0, 10.4, 10.2, 9.8) },
    { material: 3, shape: cut(ellipsoid(0, 30.4, -1.4, 12, 11.4, 11.2), box(0, 24.4, 12, 8.8, 9.6, 10, 1)) },
    { material: 1, shape: cut(lathe([[7.8, 38.4], [9.4, 41.8]], 0.5), lathe([[6.6, 39.6], [8.4, 46]], 0.1)) },
    ...[-1, -0.55, 0, 0.55, 1].map((u) => { const x = u * 9.6, z = Math.sqrt(Math.max(0, 92 - x * x)); return { material: 1, shape: stick([x * 0.95, 41, z * 0.95], [x * 1.12, 46.4 + (1 - Math.abs(u)) * 5, z * 0.9], 2.0, 0.5) }; }),
    { material: 4, shape: sphere(0, 42, 9.6, 1.9) }, hands(13.8)] },
  sable: { parts: [...base(12.6), robe(12.6, 16, 5.8),
    { material: 0, shape: sphere(0, 27.6, 0, 10.2) },
    { material: 2, shape: cut(blend(2.4, lathe([[12, 15], [11.6, 24], [11.4, 33], [7.8, 41], [2.6, 47.4]], 0.6), sphere(0, 47.6, 0, 1.8)), lathe([[10, 12], [10, 33]], 0.1), box(0, 25, 14, 8.6, 9.2, 10, 1.4)) },
    { material: 1, shape: cut(lathe([[12.4, 14.4], [12.2, 16]], 0.4), box(0, 15, 14, 4, 6, 12, 0.1)) },
    { material: 1, shape: union(box(0, 38.6, 9.4, 1.2, 3.4, 1.2, 0.2), box(0, 39.4, 9.4, 2.8, 1.1, 1.2, 0.2)) }, hands(13.6)] },
  onyx: { parts: [...base(14.4), robe(14.4, 17, 7.2), { material: 2, shape: cut(lathe([[14.6, 8], [12, 16], [10.6, 20.4]], 0.9), box(0, 12, 14, 5, 14, 14, 0.2)) },
    { material: 3, shape: both(ellipsoid(8.6, 19.6, 1.6, 4.6, 2.8, 5)) },
    { material: 0, shape: blend(1.4, sphere(0, 28.8, 0, 10.8), box(0, 23.4, 2, 7.2, 4.4, 7.4, 2.4)) },
    { material: 1, shape: cut(lathe([[10, 36.6], [11, 41]], 0.6), lathe([[8.8, 38.4], [9.6, 46]], 0.1)) },
    ...[-1, -0.5, 0, 0.5, 1].map((u) => { const x = u * 10.6, z = Math.sqrt(Math.max(0, 113 - x * x)); return { material: 1, shape: stick([x * 0.96, 40, z * 0.96], [x * 1.02, 45.6 + (u ? 0 : 1.6), z], 2.3, 0.8) }; }),
    { material: 4, shape: union(sphere(0, 41.2, 10.8, 1.8), both(sphere(7.4, 41, 8, 1.4))) },
    { material: 1, shape: union(box(0, 50.8, 0, 1.5, 4.4, 1.4, 0.2), box(0, 51.6, 0, 3.8, 1.4, 1.4, 0.2)) }, hands(14.4, 14.2, 4.6, 3)] },
};

/** The player's own figure in the six forms it can take. Body in the player's colour, cape in a second one. */
export const HERO = {
  p: [...base(12.4), robe(12.4, 16, 5.6), cape(12.4), scarf(18.2, 6.2, 2.1), { material: 0, shape: sphere(0, 29.2, 0, 11.4) }, hands(13.4)],
  n: [...CAST.gallop.parts.filter((p) => p.material !== 2), cape(13), scarf(12.6, 9.4, 2.2)],
  b: [...base(12.6), robe(12.6, 16, 5.8), cape(12.6), scarf(17.8, 6.4, 1.9), { material: 0, shape: cut(blend(2, sphere(0, 28, 0, 10.8), lathe([[10.8, 29], [9.8, 34], [6.6, 40.6], [2.8, 45]], 0.6)), turn(box(6.2, 40.4, 6, 1.1, 6.2, 12, 0.1), 0.5, 6.2, 40.4)) }, { material: 1, shape: sphere(0, 47.4, 0, 2.4) }, hands(13.6)],
  r: [...base(14), cape(14), { material: 0, shape: lathe([[11, 6], [9.4, 10], [9.2, 27], [10.6, 30]], 0.6) }, { material: 1, shape: lathe([[11.2, 30.6], [11.2, 32]], 0.6) }, scarf(14.4, 9.6, 2), { material: 0, shape: cut(lathe([[11.6, 32.6], [12, 41]], 0.5), lathe([[8.4, 36], [8.6, 49]], 0.1), ...[0, 1, 2].map((i) => box(0, 41.6, 0, 2.0, 4.2, 20, 0.1, (i * Math.PI) / 3 + Math.PI / 6))) }, hands(14.6, 13.6, 4.5, 3)],
  q: [...base(13.2), robe(13.2, 16, 5.4), cape(13.2), scarf(18, 6.2, 2), { material: 0, shape: sphere(0, 28.8, 0, 11) }, ...crown(38, 9.2, 8, 4.4), hands(13.6)],
  k: [...base(13.6), robe(13.6, 16, 6), cape(13.6), scarf(18, 6.6, 2.2), { material: 0, shape: sphere(0, 28.4, 0, 11) }, ...crown(37, 9.8, 8, 3.2), { material: 2, shape: ellipsoid(0, 41, 0, 8.2, 4.6, 8.2) }, { material: 1, shape: union(box(0, 49, 0, 1.5, 4, 1.4, 0.2), box(0, 49.8, 0, 3.6, 1.4, 1.4, 0.2)) }, hands(13.8)],
};
const model = (parts) => bake(parts, { w: 48, h: 60, foot: 5.4, tilt: 14, ss: 3, light: [-0.55, 0.68, 0.7], glint: 0.5 }, [0.2, 0.36, 0.5, 0.66, 0.84]);

const DRESS = {
  pip: ["sky", "gold", "coral"], bramble: ["sand", "gold", "rose", "moss"], gallop: ["jade", "pine", "gold"], bea: ["ivory", "gold", "lilac"], vera: ["ivory", "gold", "violet", "gold", "cyan"],
  cassius: ["ivory", "gold", "coral", "snow"], vex: ["ivory", "coal", "blood", "blood", "magenta"], sable: ["night", "silver", "coal"], onyx: ["coal", "silver", "violet", "silver", "cyan"],
};
/** Body, trim, cape, extra, gem for each colour a player can own. */
export const COLOURS = {
  gold: ["gold", "ivory", "coral"], red: ["coral", "gold", "sky"], blue: ["sky", "gold", "coral"], green: ["jade", "gold", "violet"], purple: ["lilac", "gold", "rose"],
  snow: ["snow", "silver", "sky"], diamond: ["cyan", "silver", "lilac"], lava: ["blood", "gold", "coal"], void: ["coal", "silver", "violet"],
  rose: ["rose", "ivory", "moss"], moss: ["moss", "gold", "bark"], pumpkin: ["pumpkin", "moss", "bark"], mint: ["mint", "snow", "coral"], ash: ["ash", "pumpkin", "coal"], orchid: ["magenta", "silver", "sky"], silver: ["silver", "gold", "night"],
};

// 16 wide, centred on the head. x ink, w white, k cheek, m mouth, t tongue, d tear or sweat, e glow, E bright glow
const FACE = {
  idle: `
................
..xx........xx..
.xwwx......xwwx.
.xwxx......xwxx.
.xxxx......xxxx.
..xx........xx..
kk....x..x....kk
kk.....xx.....kk`,
  blink: `
................
................
................
.x..x......x..x.
.xxxx......xxxx.
................
kk....x..x....kk
kk.....xx.....kk`,
  happy: `
................
..xx........xx..
.xxxx......xxxx.
.x..x......x..x.
................
kk...xxxxxx...kk
kk...xmttmx...kk
......xttx......
.......xx.......`,
  think: `
..xxx...........
...........xxx..
..xx........xx..
.xxww......xxww.
.xxwx......xxwx.
.xxxx......xxxx.
..xx........xx..
.....xxxx.......`,
  sad: `
...x........x...
.xx..........xx.
..xx........xx..
.xwwx......xwwx.
.xwxx......xwxx.
..xx........xx.d
kk.....xx.....kd
kk....x..x....kk`,
  shock: `
..xxx......xxx..
.xwwwx....xwwwx.
.xwxwx....xwxwx.
.xwwwx....xwwwx.
..xxx......xxx..
.......xx.......
kk....xmmx....kk
kk....xmmx....kk
.......xx.......`,
  smug: `
.xxx........xxx.
................
.xxxxx....xxxxx.
..xwx......xwx..
..xxx......xxx..
................
kk.........x..kk
kk....xxxxx...kk`,
};
const GLOW = {
  idle: `
................
.ee..........ee.
.eEEe......eEEe.
..eEEe....eEEe..
...eee....eee...
................
................`,
  blink: `
................
................
................
..eeee....eeee..
................`,
  happy: `
................
..eee......eee..
.eEEEe....eEEEe.
.e...e....e...e.
................
.....e....e.....
......eeee......`,
  think: `
................
.eee............
.eEEe......eeee.
.eEEe......eEEe.
..ee........ee..
................
......eeee......`,
  sad: `
................
....e......e....
..eEe......eEe..
.eEEe......eEEe.
..ee........ee..
................
......eeee......
.....e....e.....`,
  shock: `
..eee......eee..
.eEEEe....eEEEe.
.eEEEe....eEEEe.
.eEEEe....eEEEe.
..eee......eee..
................
.......ee.......
.......ee.......`,
  smug: `
................
.eeee......eeee.
..eEEe....eEEe..
...ee......ee...
................
..........e.....
.....eeeee......`,
};
// what each head adds: lashes, brows, glasses; dx, dy move the face
const LOOK = {
  pip: { dy: 25, dx: 16 }, bramble: { dy: 27, dx: 16, brow: "moss" }, bea: { dy: 27, dx: 16, glasses: true }, vera: { dy: 26, dx: 16, lash: true, lips: "rose" },
  cassius: { dy: 24, dx: 16, brow: "snow", noMouth: true }, vex: { dy: 25, dx: 16, lash: true, angry: true, lips: "blood" }, sable: { dy: 26, dx: 16, glow: ["#7f94c8", "#e9f6ff"] }, onyx: { dy: 25, dx: 16, glow: ["#1c92ae", "#8cf0ee"], angry: true },
};
// Gallop's eye, seen from the side
const HORSE = {
  idle: [`.xxx.`, `xwwxx`, `xwxxx`, `xxxxx`, `.xxx.`], blink: [`.....`, `.....`, `x...x`, `.xxx.`, `.....`], happy: [`.xxx.`, `x...x`, `.....`, `.....`, `.....`], think: [`.xxx.`, `xxwwx`, `xxwxx`, `xxxxx`, `.xxx.`],
  sad: [`..xxx`, `xxwwx`, `xxwxx`, `.xxx.`, `...d.`], shock: [`.xxx.`, `xwwwx`, `xwxwx`, `xwwwx`, `.xxx.`], smug: [`xxxxx`, `.xwxx`, `.xxxx`, `..xx.`, `.....`],
};
Object.assign(LOOK, { p: { dy: 25, dx: 16 }, b: { dy: 27, dx: 16 }, r: { dy: 27, dx: 16 }, q: { dy: 26, dx: 16, lash: true }, k: { dy: 26, dx: 16 } });

/** Draws the face of `k` for a mood onto a dressed figure; `body` is the ramp its skin is painted with. */
export function face(out, k, mood, body) {
  const L = LOOK[k] && { ...LOOK[k], ...(body === "coal" && k.length === 1 ? { glow: ["#1c92ae", "#8cf0ee"], lash: false } : {}) }, ink = "#1a1030", put = (x, y, c) => { if (out[y]?.[x]) out[y][x] = c; };
  const cheek = k === "pip" ? "#8f8fe8" : ["ivory", "sand"].includes(body) ? "#ff9f8f" : mix(RAMPS[body][3], "#ff8fa0", 0.55);
  if (!L) {
    HORSE[mood].forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") put(18 + i, 21 + j, c === "w" ? "#ffffff" : c === "d" ? "#7fbdf8" : ink); }));
    put(8, 28, RAMPS[body][0]); put(9, 28, RAMPS[body][1]);
    const m = mood === "happy" ? [[10, 32], [11, 33], [12, 33], [13, 33], [14, 32], [11, 32], [12, 32], [13, 32]] : mood === "sad" ? [[9, 33], [10, 32], [11, 32], [12, 33]] : mood === "shock" ? [[9, 32], [10, 32], [9, 33], [10, 33]] : [[9, 32], [10, 33], [11, 33], [12, 33], [13, 32], [14, 31]];
    m.forEach(([x, y], i) => put(x, y, mood === "happy" && i > 4 ? "#ff9fae" : ink));
    for (const [x, y] of [[15, 28], [16, 28], [15, 29], [16, 29]]) put(x, y, cheek);
    return out;
  }
  (L.glow ? GLOW : FACE)[mood].trim().split("\n").forEach((r, j) => [...r].forEach((c, i) => {
    if (c === "." || (c === "k" && L.glow) || (L.noMouth && j > 5 && c !== "k" && mood !== "shock")) return;
    put(L.dx + i, L.dy + j, { x: ink, w: "#ffffff", k: cheek, m: "#8f2142", t: "#ff7f8f", d: "#bfe3ff", e: L.glow?.[0], E: L.glow?.[1] }[c]);
  }));
  const eye = L.dy + 1;
  if (L.lash && mood !== "blink" && mood !== "happy") for (const [x, y] of [[0, 1], [-1, 0], [15, 1], [16, 0]]) put(L.dx + x, eye + y, ink);
  if (L.angry && ["idle", "smug", "think"].includes(mood)) for (const [x, y] of [[1, -2], [2, -2], [3, -1], [4, 0], [5, 0]]) for (const X of [x, 15 - x]) put(L.dx + X, L.dy + y + 1, L.glow ? L.glow[0] : ink);
  if (L.brow) { const up = mood === "shock" || mood === "happy" ? -2 : -1; for (let x = 1; x < 5; x++) for (let y = 0; y < 2; y++) for (const X of [x, 15 - x]) put(L.dx + X, L.dy + up + y, RAMPS[L.brow][y ? 3 : 5]); }
  if (L.glasses) {
    for (const X of [0, 10]) for (let a = 0; a < 6; a++) for (const Y of [0, 7]) put(L.dx + X + a, L.dy + Y, "#c0711f");
    for (const X of [-1, 5, 10, 16]) for (let b = 1; b < 7; b++) put(L.dx + X, L.dy + b, "#c0711f");
    for (let x = 6; x < 10; x++) put(L.dx + x, L.dy + 3, "#eaa234");
  }
  return out;
}

export const MOODS = Object.keys(FACE), CHARACTERS = Object.keys(DRESS), FORMS = Object.keys(HERO);
const strip = (rows) => { const g = canvas(MOODS.length * 48, rows.length * 60); rows.forEach(([cells, k, ramps], j) => MOODS.forEach((mood, i) => stamp(g, face(dress(cells, ramps.map((n) => RAMPS[n ?? "gold"]), INK.soft), k, mood, ramps[0]), i * 48, j * 60))); return g; };
/** One row per character, one column per mood. */
export const castSheet = () => strip(CHARACTERS.map((k) => [model(CAST[k].parts), k, DRESS[k]]));
/** One sheet per colour: one row per form, one column per mood. */
export function heroSheets() {
  const cells = FORMS.map((k) => model(HERO[k]));
  return Object.fromEntries(Object.entries(COLOURS).map(([id, [body, trim, cloth]]) => [id, strip(FORMS.map((k, i) => [cells[i], k, [body, trim, cloth, trim, "cyan"]]))]));
}
