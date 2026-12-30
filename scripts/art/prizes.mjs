import { blend, box, cut, ellipsoid, lathe, sphere, stick, union } from "./sdf.mjs";
import { bake, canvas, clamp, dress, fbm, noise, stamp } from "./lib.mjs";
import { INK, RAMPS } from "./palettes.mjs";
import { piece } from "./pieces.mjs";

// What comes out of the capsule machine and can be looked at: friends, things on the ground, things in the sky, and the machine itself.
const m = (ramp, ...shapes) => ({ ramp, shape: shapes.length > 1 ? union(...shapes) : shapes[0] });
const both = (f) => (x, y, z) => f(Math.abs(x), y, z);
const moved = (f, dx, dy = 0, dz = 0) => (x, y, z) => f(x - dx, y - dy, z - dz);
const spin = (f, a, px, py) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(px + c * (x - px) + s * (y - py), py - s * (x - px) + c * (y - py), z); };
/** Leaves of a body only what lies in the lit part of a wave around its axis: stripes. */
const stripes = (f, n, phase = 0) => (x, y, z) => Math.max(f(x, y, z) - 0.12, Math.cos(n * Math.atan2(z, x) + phase) * Math.hypot(x, z) * 0.22);

function paint(parts, w, h, { foot = 2, tilt = 12, turn = 0, line = INK.soft } = {}) {
  const names = [...new Set(parts.map((p) => p.ramp))];
  const cells = bake(parts.map((p) => ({ material: names.indexOf(p.ramp), shape: p.shape })), { w, h, foot, tilt, turn, ss: 4, light: [-0.55, 0.68, 0.7], glint: 0.55 }, [0.2, 0.36, 0.5, 0.66, 0.84]);
  return dress(cells, names.map((n) => RAMPS[n]), line);
}
const put = (g, x, y, c) => { if (g[y]?.[x] !== undefined) g[y][x] = c; };

// ---- Friends: small bodies, big heads, the same light as everybody else ----
export const FRIEND = 36;
const sitting = (ramp, R = 8.4, y = 15.5) => m(ramp, blend(2, ellipsoid(0, 5.4, 0, 6.4, 5.6, 5.6), ellipsoid(0, y, 0.6, R, R * 0.9, R * 0.86)));
const feet = (ramp, x = 3.4, r = 2.2) => m(ramp, both(ellipsoid(x, 1.5, 4.2, r, 1.7, r * 1.2)));
const belly = (ramp) => m(ramp, ellipsoid(0, 5.2, 3.4, 4, 4, 3));
const muzzle = (ramp, y = 13, w = 3.4) => m(ramp, ellipsoid(0, y, 7.2, w, 2.2, 2.2));
const wing = (x, y, r) => both(cut((X, Y, Z) => Math.max(Math.hypot(X - x, Y - y) - r, Math.abs(Z + 3) - 0.9), sphere(x + 1, y - r * 0.76, -3, r * 0.75), sphere(x + r, y - r * 0.4, -3, r * 0.6)));
/** `eyes`: the row of the eyes' upper edge, and how far they stand from the middle; `mouth` false when the model has one. */
export const FRIENDS = {
  chick: { parts: [m("gold", blend(2, ellipsoid(0, 7.4, 0, 7.6, 6.8, 6.6), ellipsoid(0, 13.6, 0.6, 7, 6.2, 6))), m("gold", both(ellipsoid(7.6, 7.4, 0.6, 1.8, 3.8, 3))), m("coral", ellipsoid(0, 12, 7.4, 2, 1.1, 1.8)), m("coral", both(ellipsoid(2.6, 0.9, 3.6, 2, 0.9, 2))), m("gold", stick([0, 19.4, 0], [1.6, 23, 0], 1, 0.4), stick([0, 19.4, 0], [-1.4, 22.4, 0], 0.9, 0.4))], eyes: 20, mouth: false },
  hare: { parts: [sitting("sand"), belly("ivory"), feet("sand"), m("sand", both(stick([3.2, 20, 0], [5, 30, -1], 2.1, 1.7))), m("rose", both(stick([3.3, 22, 1.5], [4.7, 28, 0.6], 1, 0.8))), muzzle("ivory"), m("ivory", sphere(6, 4.4, -3, 2.4))], eyes: 19 },
  hedgehog: { parts: [m("bark", (x, y, z) => { const r = Math.hypot(x, y - 11.4, z + 2), a = Math.atan2(y - 11.4, x), b = Math.hypot(x, y - 11.4) / (r || 1); return (r - 9.8 - 1.8 * Math.abs(Math.sin(a * 6.5)) * b) * 0.6; }), m("sand", ellipsoid(0, 9.4, 4.4, 7.8, 7.8, 5.2)), m("sand", both(sphere(6.6, 16.4, 4, 2))), m("ivory", ellipsoid(0, 6.4, 8, 3.8, 3, 2.4)), m("coal", sphere(0, 8.6, 10.4, 1.2)), feet("sand"), m("rose", both(ellipsoid(5.2, 7.6, 8, 1.4, 0.9, 0.9)))], eyes: 20, mouth: false },
  fox: { parts: [sitting("coral", 8.2, 15), belly("ivory"), feet("bark"), m("coral", both(stick([4.8, 19.6, 0], [7, 25.6, 0], 2.8, 0.7))), m("bark", both(stick([6.4, 24, 0.2], [7.1, 26, 0.2], 1.2, 0.6))), m("ivory", both(ellipsoid(4.2, 12.6, 5.2, 3.8, 2.6, 2.4))), m("ivory", ellipsoid(0, 12.4, 7.4, 2.6, 1.8, 2.4)), m("coal", sphere(0, 13.4, 9.6, 0.9)), m("coral", stick([6, 3, -3], [11.6, 8.6, -4], 2.4, 3)), m("ivory", sphere(12.2, 10.4, -4, 2.2))], eyes: 19 },
  snail: { parts: [m("lilac", blend(1.4, stick([-8, 2.4, 1], [7, 2.2, 1], 2.4, 1.4), stick([-8, 2.6, 1], [-8.6, 9, 1.6], 2.4, 3.4))), m("gold", ellipsoid(2, 9.6, 0, 7.6, 7.6, 5)), m("bronze", (x, y, z) => { const dx = x - 2, dy = y - 9.6, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return Math.max(Math.abs(((((r / 2.6 - a / (2 * Math.PI)) % 1) + 1) % 1) - 0.5) * 2.6 - 0.36, ellipsoid(2, 9.6, 0, 7.8, 7.8, 5.3)(x, y, z)); }), m("lilac", stick([-9.4, 11, 2], [-11, 16, 2.4], 0.9, 0.8), stick([-7, 11, 2], [-6.6, 16, 2.4], 0.9, 0.8), sphere(-11, 16.6, 2.4, 1.5), sphere(-6.6, 16.6, 2.4, 1.5))], snail: true },
  owl: { parts: [m("bark", blend(2, ellipsoid(0, 7, 0, 7.4, 7, 6.2), ellipsoid(0, 16, 0, 8.6, 7.6, 7.2))), m("sand", ellipsoid(0, 7, 3.4, 4.6, 5, 3.4)), m("bark", both(stick([5.4, 21, 0], [7.4, 25.4, 0], 2, 0.6))), m("ivory", both(ellipsoid(3.6, 16.2, 5.6, 3.8, 3.8, 2.4))), m("gold", stick([0, 14.8, 8.6], [0, 13, 9.4], 1.2, 0.4)), m("bark", both(ellipsoid(7.8, 8, 0, 2, 5.4, 4))), m("gold", both(ellipsoid(2.4, 0.8, 4.4, 1.6, 0.9, 1.6)))], eyes: 18, mouth: false },
  penguin: { parts: [m("navy", ellipsoid(0, 11.5, 0, 8.4, 11.4, 7.2)), m("snow", ellipsoid(0, 7.4, 3.4, 5.8, 6.6, 5.2)), m("snow", both(ellipsoid(2.8, 17, 4.6, 3.2, 3.2, 3))), m("gold", stick([0, 15, 7.6], [0, 13.6, 10], 1.7, 0.5)), m("gold", both(ellipsoid(3, 0.9, 4, 2.4, 1, 2.6))), m("navy", both(stick([7.4, 13, 0], [11.2, 6.4, 1], 2, 1.1))), m("coral", lathe([[8, 10.8], [8.1, 12.4]], 0.6), stick([4.6, 11, 6.4], [5.4, 5.8, 7.4], 1.5, 1.8))], eyes: 16, near: 2, mouth: false },
  bear: { parts: [sitting("snow", 8.8, 15.4), m("snow", both(sphere(6.4, 22.4, 0, 2.7))), m("rose", both(sphere(6.4, 22.2, 1.7, 1.4))), m("ivory", ellipsoid(0, 12.8, 7.4, 3.8, 2.8, 2.4)), m("coal", ellipsoid(0, 14.2, 9.7, 1.5, 1.1, 0.8)), feet("snow", 4, 2.6), m("snow", both(ellipsoid(6.8, 6.6, 2.6, 2.2, 3.6, 2.4))), m("sky", lathe([[6.6, 8.6], [6.9, 10]], 0.6), stick([-3.4, 9, 6], [-4, 4.6, 6.6], 1.4, 1.7))], eyes: 18 },
  golem: { parts: [m("silver", box(0, 8.4, 0, 7.4, 6, 5.4, 2)), m("silver", box(0, 18.6, 0.6, 6.8, 5, 5, 1.8)), m("silver", both(box(10.2, 8.4, 0.4, 2.6, 4.8, 3, 1.2))), m("silver", both(box(3.8, 1.6, 0.6, 2.8, 1.9, 3.4, 0.7))), m("jade", ellipsoid(-1.6, 23.6, 0, 4.4, 1.5, 3.6), ellipsoid(-10.4, 13.4, 0.4, 2.4, 1, 2.4)), m("pumpkin", stick([-2, 11.4, 5.2], [0.4, 8.6, 5.3], 0.7), stick([0.4, 8.6, 5.3], [-1, 5.4, 5.3], 0.7), stick([0.4, 8.6, 5.3], [3, 7.6, 5.3], 0.6))], eyes: 14, look: ["#ffdf9e", "#f4882c"], mouth: false },
  dragon: { parts: [sitting("jade", 8, 15.6), belly("gold"), feet("jade"), m("gold", both(stick([3, 21, -1], [5, 27, -2], 1.5, 0.5))), m("violet", wing(8.4, 9.6, 7.8)), m("jade", stick([5, 2.6, -2], [11, 3.4, -1], 2.2, 1.2), stick([11, 3.4, -1], [13.6, 7, -1], 1.2, 0.8)), m("gold", stick([13.4, 6.6, -1], [15, 9.4, -1], 1.4, 0.3)), m("jade", ellipsoid(0, 13.2, 6.8, 4, 2.6, 2.6)), m("gold", sphere(0, 22.6, 0.6, 1.1), sphere(0, 21, -3.6, 1.2))], eyes: 18 },
  bat: { parts: [m("violet", ellipsoid(0, 15, 0, 7.2, 7, 6)), m("violet", both(stick([3.8, 20, 0], [6.4, 26, 0], 2.6, 0.6))), m("rose", both(stick([4.2, 21, 1.6], [6, 24.6, 1.2], 1.2, 0.4))), m("plum", wing(10.4, 15, 7.4)), m("lilac", ellipsoid(0, 12.4, 4.6, 4, 3.6, 2.4)), m("violet", both(ellipsoid(2.6, 8, 2, 1.2, 1, 1.4)))], eyes: 18, fangs: true },
  unicorn: { parts: [sitting("snow", 8, 15), m("blush", ellipsoid(0, 12, 6.6, 4, 2.8, 3)), m("gold", stick([0, 21.6, 3], [0, 31, 4.6], 1.7, 0.4)), m("snow", both(stick([4.8, 20.4, 0], [6.6, 25, 0], 1.8, 0.5))), m("magenta", sphere(0.6, 21.6, -1, 2.9), sphere(6.4, 19.4, -1.6, 3), sphere(8.6, 15, -1.8, 3), sphere(8.8, 10.4, -1.6, 2.6), sphere(8, 6.4, -1.4, 2)), m("violet", feet("violet").shape), m("magenta", stick([-6, 5, -3], [-10.4, 4, -3], 1.6, 2.2), stick([-10.4, 4, -3], [-11.6, 8.4, -3], 2, 0.8))], eyes: 18, mouth: false },
  mouse: { parts: [sitting("silver", 7.4, 12.8), m("silver", both(ellipsoid(7, 20.4, -0.6, 4.8, 5, 1.6))), m("rose", both(ellipsoid(7, 20.4, 0.9, 3.1, 3.3, 1))), m("rose", stick([5, 2, -3], [11, 2.6, -2], 0.9, 0.8), stick([11, 2.6, -2], [12.8, 7.6, -2], 0.8, 0.5)), feet("rose", 3.2, 1.8), m("rose", sphere(0, 11.4, 7.6, 1)), m("gold", cut(box(0, 4.6, 6.6, 4, 2.6, 1.8, 0.3), sphere(1.8, 5.6, 8.4, 1.1), sphere(-2, 3.6, 8.4, 0.9)))], eyes: 20, mouth: false },
  cat: { parts: [sitting("coal"), m("coal", both(stick([4.8, 20, 0], [6.8, 26.4, 0], 2.8, 0.6))), m("rose", both(stick([5, 20.8, 1.8], [6.4, 24.4, 1.2], 1.3, 0.4))), m("snow", ellipsoid(0, 5, 3.6, 3.4, 4, 3)), m("snow", ellipsoid(0, 12.4, 7, 2.8, 1.8, 2)), feet("snow"), m("coral", lathe([[6, 8.8], [6.2, 9.8]], 0.5)), m("gold", sphere(0, 8.4, 6.6, 1.4)), m("coal", stick([6, 3, -3], [12, 5, -3], 2, 1.8), stick([12, 5, -3], [11.4, 13, -3], 1.8, 1.4))], eyes: 18, look: ["#fff0a8", "#eaa234"] },
};
export function friend({ parts, eyes, near = 3, look, mouth = true, fangs, snail }, shut = false) {
  const g = paint(parts, FRIEND, FRIEND), ink = "#1a1030", c = FRIEND / 2;
  if (snail) { for (const x of [c - 12, c - 7]) { if (shut) put(g, x + 1, 17, ink); else for (const j of [16, 17]) put(g, x + 1, j, ink); } return g; }
  for (const s of [-1, 1]) {
    const x = s < 0 ? c - near - 2 : c + near;
    if (shut) { put(g, x, eyes + 1, ink); put(g, x + 1, eyes + 1, ink); continue; }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) put(g, x + i, eyes + j, look && !(j === 1 && i === (s < 0 ? 1 : 0)) ? look[j > 1 ? 1 : 0] : ink);
    if (!look) put(g, x, eyes, "#ffffff");
  }
  if (mouth) { put(g, c - 1, eyes + 4, ink); put(g, c, eyes + 4, ink); }
  if (fangs) { put(g, c - 2, eyes + 5, "#ffffff"); put(g, c + 1, eyes + 5, "#ffffff"); }
  return g;
}

// ---- Things that stand on the ground, 48 x 52 ----
export const THING = [48, 52];
const flame = (s, x = 0, z = 0) => { const f = (...g) => { const u = blend(1.6, ...g); return (X, Y, Z) => u((X - x) / s, Y / s, (Z - z) / s) * s; }, lick = (a, b, c, r) => blend(1.4, stick(a, b, r, r * 0.55), stick(b, c, r * 0.55, 0.2)); return [m("coral", f(ellipsoid(0, 6, 0, 7.6, 6, 6), lick([0, 9, 0], [2, 18, 0], [-1, 27, 0], 5), lick([-5, 6, 0], [-7.4, 13, 0], [-5, 19, 0], 3), lick([5, 6, 0], [7.4, 11, 0], [6.2, 16.4, 0], 2.8))), m("pumpkin", f(ellipsoid(0, 5, 4, 5.6, 4.8, 3.6), lick([0, 7, 4], [-1.4, 13, 4], [1, 19.4, 3], 3.6), lick([3, 5, 4], [4.6, 9, 4], [4, 13, 3], 2))), m("sun", f(ellipsoid(0, 3.8, 6.6, 3.4, 3.4, 2.4), lick([0, 5, 6.6], [0.8, 8.6, 6.4], [-0.4, 12.4, 6], 2)))]; };
const sunflower = (x, h, R, z = 0) => [m("pine", stick([x * 0.7, 0, z], [x, h, z], 1.1, 0.9)), m("moss", ellipsoid(x * 0.8 - 3, h * 0.42, z + 0.6, 3.4, 1.5, 1.4), ellipsoid(x * 0.86 + 3, h * 0.6, z + 0.6, 3.2, 1.4, 1.4)), m("gold", (X, Y, Z) => { const dx = X - x, dy = Y - h, r = Math.hypot(dx, dy); return Math.max(r - R - 1.1 * Math.cos(9 * Math.atan2(dy, dx)), Math.abs(Z - z - 1) - 1.1) * 0.75; }), m("bark", ellipsoid(x, h, z + 2, R * 0.56, R * 0.56, 1.7))];
const pumpkin = (x, y, z, r) => [m("pumpkin", (X, Y, Z) => { const dx = X - x, dz = Z - z; return ellipsoid(0, y, 0, r, r * 0.8, r)(dx, Y, dz) + Math.abs(Math.sin(Math.atan2(dz, dx) * 5 + 0.3)) ** 0.7 * -0.9 + 0.6; }), m("pine", stick([x, y + r * 0.7, z], [x + r * 0.16, y + r * 1.12, z], r * 0.14 + 0.3, r * 0.1 + 0.2))];
const roof = (more) => (x, y, z) => Math.max(Math.abs(Math.abs(z) * 0.72 + y - 41) * 0.8 - 1.5 - more, Math.abs(x) - 17, 31 - y, y - 42);
export const THINGS = {
  sunflowers: { parts: [...sunflower(-12, 23, 6), ...sunflower(1, 34, 7.4, -2), ...sunflower(13.6, 19, 5.4)] },
  beehive: { parts: [m("bark", box(0, 5, 0, 14, 1.4, 9, 0.4), ...[-11, 11].map((x) => stick([x, 0, 4], [x * 0.9, 5, 3], 1.3)), ...[-11, 11].map((x) => stick([x, 0, -5], [x * 0.9, 5, -4], 1.3))), m("sand", ...[[8.8, 11.4], [13, 12.2], [17.4, 11.4], [21.6, 9], [25.4, 5.4]].map(([y, r]) => (x, Y, z) => Math.hypot(Math.max(Math.hypot(x, z) - r + 2.4, 0), Y - y) - 2.7)), m("coal", (x, y, z) => Math.max(Math.hypot(x, (y - 11.2) * 0.9) - 2.9, Math.abs(z - 11) - 2.6))], dots: [[4, 15], [41, 10], [40, 25]] },
  mushroom: { parts: [m("ivory", lathe([[9.4, 0], [8.4, 8], [7.8, 16]], 0.5)), m("coral", (x, y, z) => Math.max(ellipsoid(0, 15, 0, 18.6, 17.4, 15)(x, y, z), 15.4 - y)), m("blush", ellipsoid(0, 15.4, 0, 16.4, 1.6, 13.4)), m("snow", sphere(-8.4, 25.4, 8, 3.2), sphere(4.4, 30, 5.6, 2.8), sphere(12, 21.6, 7.4, 2.9), sphere(-15.4, 18.6, 4.6, 2.2), sphere(0.6, 20.8, 13, 2.5)), m("bark", box(-1.4, 4.6, 8.4, 3, 4.8, 1.2, 0.9)), m("sun", (x, y, z) => Math.max(Math.hypot(x - 5.4, y - 9.4) - 2, Math.abs(z - 7) - 1.2)), m("silver", box(9.4, 31, -3, 2.2, 4.6, 2.2, 0.4))], knob: [22, 41] },
  campfire: { parts: [m("bark", stick([-10, 2, 5], [9, 4.4, -3], 2.2), stick([10, 2, 5], [-9, 4.4, -3], 2.2), stick([0, 2, 8.4], [0, 4.6, -6], 2.2)), m("silver", ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * Math.PI + 0.2; return ellipsoid(Math.cos(a) * 15, 1.6, Math.sin(a) * 9.6, 2.9, 2.3, 2.4); })), ...flame(1.25)] },
  pumpkins: { parts: [...pumpkin(-6, 11, 0, 14), ...pumpkin(12.6, 6, 6, 7.8), ...pumpkin(15.6, 14.4, -5, 5)] },
  scarecrow: { parts: [m("bark", stick([0, 0, 0], [0, 30, 0], 1.3), stick([-16, 21, 0], [16, 21, 0], 1.1)), m("sky", box(0, 17, 0, 6.6, 6.4, 3.6, 1.6), both(stick([6, 21, 0], [12, 20.6, 0], 2.9, 2.4))), m("coral", lathe([[5.2, 22.8], [5.4, 24.2]], 0.6)), m("sand", sphere(0, 29, 0.6, 5.6)), m("bark", lathe([[9.6, 32.6], [9.6, 33]], 0.6), lathe([[5.4, 33], [2, 41]], 0.5)), m("gold", both(union(stick([13.4, 20.6, 0], [17, 22.4, 0], 1.1, 0.4), stick([13.4, 20.6, 0], [17, 19, 0], 1.1, 0.4))), ...[-4, -1.4, 1.4, 4].map((x) => stick([x, 11, 1], [x * 1.3, 7.6, 1.4], 1.1, 0.4))), m("coal", ellipsoid(12.4, 25.4, 0, 3, 2.3, 2.2), sphere(14.6, 28, 0.4, 1.9), stick([10, 25, 0], [6.8, 24, 0], 1.4, 0.6)), m("gold", stick([16, 28, 0.6], [18.2, 27.4, 0.6], 0.8, 0.3))], face: [22, 18] },
  snowman: { parts: [m("snow", sphere(0, 8.8, 0, 10), sphere(0, 23, 0, 7.4)), m("coal", lathe([[7.8, 29], [7.8, 29.6]], 0.6), lathe([[5, 29.6], [5, 38]], 0.5), sphere(0, 12, 9.4, 1.1), sphere(0, 7.4, 9.8, 1.1)), m("coral", lathe([[5.4, 31], [5.4, 32.2]], 0.4), lathe([[6, 16.8], [6.2, 18.4]], 0.9), stick([4, 17, 5.4], [5.4, 10.6, 8], 1.7, 2)), m("pumpkin", stick([0, 22.6, 7], [1.4, 22, 12.4], 1.5, 0.4)), m("bark", both(stick([8, 14, 0], [17, 21, 0], 0.9, 0.7)), both(stick([14, 18.6, 0], [17.4, 17.6, 0], 0.7, 0.5)))], face: [21, 22] },
  igloo: { parts: [m("snow", (x, y, z) => Math.max(sphere(0, 0, 0, 19)(x, y, z), -y)), m("silver", (x, y, z) => { const row = Math.floor(y / 5.2), up = Math.abs(y / 5.2 - Math.round(y / 5.2)) * 5.2, a = Math.atan2(z, x) + row * 0.28, side = Math.abs(((((a * 9) / Math.PI) % 1) + 1) % 1 - 0.5) * 5; return Math.max(sphere(0, 0, 0, 19.15)(x, y, z), Math.min(up, side) - 0.42, -y); }), m("snow", (x, y, z) => Math.max(Math.hypot(x, y) - 8.6, Math.abs(z - 16) - 7, -y)), m("night", (x, y, z) => Math.max(Math.hypot(x, y) - 5.8, Math.abs(z - 20) - 3.4, -y))], foot: 9 },
  forge: { parts: [m("bark", lathe([[10.4, 0], [10, 8]], 0.6)), m("bronze", lathe([[10.8, 5.4], [10.8, 6.4]], 0.5)), m("silver", box(0, 10, 0, 7.6, 2, 5, 0.6), box(0, 14, 0, 4.2, 3, 3.4, 0.6), box(1.6, 19.4, 0, 11.4, 3.2, 5, 0.9), stick([-8, 20, 0], [-18, 21.4, 0], 3.2, 0.7)), m("sun", (x, y, z) => Math.max(Math.abs(Math.hypot(x - 4.4, z) - 4) - 1.3, Math.abs(y - 23) - 1, z - 2.6)), m("bark", stick([13, 23.6, 2], [17, 36, 0], 1.1)), m("coal", box(12.8, 24.4, 2, 4.6, 2.6, 2.8, 0.7, 0, -0.3))], sparks: true },
  cauldron: { parts: [m("coal", (x, y, z) => Math.max(ellipsoid(0, 14, 0, 14.4, 11.6, 13)(x, y, z), y - 21.6), lathe([[12.6, 21], [13.4, 23.2]], 0.8), ...[[-9, 5], [9, 5], [0, 9]].map(([x, z]) => stick([x, 6, z * 0.7], [x * 1.2, 0, z], 1.8, 1.4))), m("jade", ellipsoid(0, 22.4, 0, 11, 1.8, 10), sphere(-4.6, 25, 3, 2.6), sphere(3, 27.4, 0, 3.2), sphere(6.6, 24.4, 3, 1.9), sphere(-1.6, 32, 0, 1.9), sphere(4.4, 36, 0, 1.3)), m("gold", both((x, y, z) => Math.hypot(Math.hypot(x - 14.6, y - 16) - 2.8, z) - 0.9)), ...flame(0.42, -6, 9), ...flame(0.5, 5, 9)] },
  fountain: { parts: [m("silver", cut(lathe([[15.4, 0], [16.6, 2], [16, 7.6], [17, 9.4]], 0.6), lathe([[14.4, 6.8], [14.8, 14]], 0.1)), lathe([[4.4, 6], [2.6, 10], [2.4, 18], [8, 21.4], [8.6, 23]], 0.5)), m("cyan", ellipsoid(0, 8, 0, 14.4, 1.2, 14.4), ellipsoid(0, 23.2, 0, 7.6, 1.3, 7.6)), m("cyan", stick([0, 23, 0], [0, 34, 0], 1.3, 0.9), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * 2 * Math.PI + 0.3, p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; return union(stick(p(0.4, 34), p(5, 35), 0.8), stick(p(5, 35), p(9, 29), 0.8), stick(p(9, 29), p(11.4, 9), 0.8, 0.6)); }))] },
  well: { parts: [m("silver", cut(lathe([[12.4, 0], [12.4, 12]], 0.7), lathe([[9.4, 8], [9.6, 20]], 0.1))), m("ash", (x, y, z) => { const row = Math.floor(y / 4), up = Math.abs(y / 4 - Math.round(y / 4)) * 4, a = Math.atan2(z, x) + row * 0.3, side = Math.abs(((((a * 5) / Math.PI) % 1) + 1) % 1 - 0.5) * 6; return Math.max(Math.hypot(x, z) - 13.25, Math.min(up, side) - 0.38, -y, y - 12); }), m("cyan", ellipsoid(0, 9.6, 0, 9.6, 1, 9.6)), m("bark", both(box(11, 20, 0, 1.4, 13, 1.6, 0.3)), stick([-12, 24, 0], [12, 24, 0], 1.3), stick([13, 24, 0], [15.6, 21, 0], 0.9)), m("violet", roof(0)), m("plum", (x, y, z) => { const row = Math.floor(y / 3.4), up = Math.abs(y / 3.4 - Math.round(y / 3.4)) * 3.4, side = Math.abs((((x / 5.6 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5) * 5.6; return Math.max(roof(0.16)(x, y, z), Math.min(up, side) - 0.42); }), m("gold", lathe([[3, 13.4], [3.8, 18]], 0.4, 0, 3)), m("sand", stick([0, 24, 1], [0, 18, 3], 0.6))] },
  statue: { statue: true },
  telescope: { parts: [m("bark", stick([0, 18, 0], [-10, 0, 5], 1.4, 1.2), stick([0, 18, 0], [10, 0, 5], 1.4, 1.2), stick([0, 18, 0], [1, 0, -8], 1.4, 1.2)), m("gold", sphere(0, 19.6, 0, 2.8)), m("navy", stick([-9, 17.4, -1], [8, 29, 3], 3.2, 4.4)), m("gold", stick([-11.6, 15.6, -1.6], [-9, 17.4, -1], 2.2, 2.6), stick([7.4, 28.6, 2.8], [10.6, 30.8, 3.6], 5, 5.2)), m("cyan", stick([11.4, 31.4, 4], [12.4, 32, 4.2], 4, 4))] },
};
export function thing(name) {
  const t = THINGS[name];
  if (t.statue) {
    const g = paint([m("silver", box(0, 2, 0, 15, 2.2, 8.4, 0.4), box(0, 7.6, 0, 12.4, 4, 6.8, 0.4), box(0, 12.6, 0, 14, 1.4, 7.8, 0.4)), m("gold", box(0, 7.4, 6.9, 5.4, 1.9, 0.6, 0.2))], ...THING, { foot: 4 });
    stamp(g, piece("n", "w", ["gold", "gold"]), 12, 4);
    return g;
  }
  const g = paint(t.parts, ...THING, { foot: t.foot ?? 5 }), ink = "#1a1030", glow = "#ffd25a", hot = "#fff0a8";
  for (const [x, y] of t.dots ?? []) { put(g, x, y, "#ffd25a"); put(g, x + 1, y, ink); put(g, x + 2, y, "#ffd25a"); put(g, x, y - 1, "#e2f4ff"); put(g, x + 1, y - 1, "#ffffff"); }
  if (t.knob) put(g, ...t.knob, glow);
  if (t.face) { const [x, y] = t.face; put(g, x - 1, y, ink); put(g, x - 1, y + 1, ink); put(g, x + 4, y, ink); put(g, x + 4, y + 1, ink); }
  if (t.sparks) for (const [x, y] of [[20, 15], [31, 12], [35, 17], [25, 9], [16, 19]]) put(g, x, y, y < 12 ? glow : hot);
  return g;
}

// ---- Things in the sky, 96 x 56 ----
export const AIR = [96, 56];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const through = (v, x, y) => v * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
const rhomb = (cx, cy, a, b, t, z = 0) => (x, y, Z) => Math.max((Math.abs(x - cx) / a + Math.abs(y - cy) / b - 1) * Math.min(a, b) * 0.8, Math.abs(Z - z) - t);
const lantern = (x, y, ramp, s = 1) => [m(ramp, (X, Y, Z) => ellipsoid(x, y, 0, 6.4 * s, 5.6 * s, 6.4 * s)(X, Y, Z) + Math.abs(Math.sin(Y / s * 1.5)) * -0.5 + 0.3), m("bronze", lathe([[2.6 * s, y + 5 * s], [2.6 * s, y + 6 * s]], 0.4, x), lathe([[2.6 * s, y - 6 * s], [2.6 * s, y - 5 * s]], 0.4, x)), m("coral", stick([x, y - 6 * s, 0], [x + 0.6, y - 11 * s, 0], 0.7, 1.1))];
export const SKIES = {
  kite: () => {
    const p = [[32, 25], [25, 20], [18, 19], [11, 15], [3, 15], [-5, 10], [-12, 10]], tail = (i) => p[i].map((v, k) => (k ? v : v - 14));
    return paint([m("coral", (x, y, z) => Math.max(spin(rhomb(24, 36, 11, 16, 0.9), -0.7, 24, 36)(x, y, z), spin((X) => X - 24, -0.7, 24, 36)(x, y, z))), m("gold", (x, y, z) => Math.max(spin(rhomb(24, 36, 11, 16, 0.9), -0.7, 24, 36)(x, y, z), spin((X) => 24 - X, -0.7, 24, 36)(x, y, z))), m("bark", spin(union(stick([24, 20.6, 1], [24, 51.4, 1], 0.5), stick([13.4, 36, 1], [34.6, 36, 1], 0.5)), -0.7, 24, 36)), m("snow", ...p.slice(1).map((_, i) => stick([...tail(i), 0], [...tail(i + 1), 0], 0.5))), ...[1, 3, 5].map((i) => m(i === 3 ? "sky" : "coral", ...[-1, 1].map((s) => stick([tail(i)[0], tail(i)[1], 0.6], [tail(i)[0] + s * 2.6, tail(i)[1] + 2.4, 0.6], 0.6, 1.5))))], ...AIR, { foot: 2, tilt: 0 });
  },
  lanterns: () => paint([...lantern(-36, 32, "sun"), ...lantern(-17, 42, "pumpkin", 0.8), ...lantern(1, 25, "sun", 1.15), ...lantern(21, 40, "pumpkin"), ...lantern(38, 24, "sun", 0.85)], ...AIR, { foot: 2, tilt: 6 }),
  balloon: () => { const hull = lathe([[2.4, 16], [6, 20], [12.4, 28], [14.6, 35.6], [13, 43], [7.4, 48.8], [1.4, 50.6]], 0.4); return paint([m("coral", hull), m("ivory", stripes(hull, 5)), m("bark", ...[-1, 1].flatMap((s) => [-1, 1].map((t) => stick([s * 3, 8, t * 3], [s * 4.4, 17.6, t * 4.4], 0.45)))), m("sand", box(0, 5, 0, 4, 3.2, 4, 0.7)), m("bark", box(0, 8.2, 0, 4.5, 0.8, 4.5, 0.4))], ...AIR, { foot: 1, tilt: 4 }); },
  cablecar: () => paint([m("coal", stick([-50, 47, -1], [50, 51, -1], 0.5)), m("silver", stick([0, 33, 0], [0, 47.4, 0], 0.9), box(0, 49, -0.4, 4, 1.4, 1.6, 0.5)), m("coral", box(0, 20, 0, 14, 10.4, 8, 3)), m("ivory", box(0, 13.6, 0, 14.4, 1.4, 8.4, 0.6)), m("glass", ...[-8.6, 0, 8.6].map((x) => box(x, 22.4, 7.8, 3.3, 4, 0.7, 0.6))), m("snow", blend(1, ellipsoid(0, 31.4, 0, 13.6, 2.3, 7.8), ellipsoid(-6, 32, 1, 6, 2.4, 6)))], ...AIR, { foot: 0, tilt: 8, turn: 0.3 }),
  airship: () => { const hull = ellipsoid(0, 35, 0, 34, 11.6, 11.6), rib = (x0) => (x, y, z) => Math.max(Math.abs(x - x0) - 0.9, hull(x, y, z) - 0.4); return paint([m("violet", hull), m("gold", rib(-18), rib(0), rib(18), (x, y, z) => Math.max(hull(x, y, z) - 0.4, x + 29)), m("coral", (x, y, z) => Math.max(Math.abs(z) - 0.9, (x - 40) * 1, 22 - x, Math.abs(y - 35) - 3 - (x - 22) * 0.62), (x, y, z) => Math.max(Math.abs(y - 35) - 0.9, x - 40, 22 - x, Math.abs(z) - 3 - (x - 22) * 0.5)), m("bark", box(-2, 19.4, 0, 13, 3.6, 4.4, 1.6)), m("sun", ...[-10, -4.6, 0.8, 6.2].map((x) => box(x, 20.4, 4.3, 1.5, 1.3, 0.6, 0.2))), m("bark", ...[-10, 6].map((x) => stick([x, 22, 0], [x, 27, 0], 0.8))), m("gold", stick([11, 19.4, 0], [14.6, 19.4, 0], 0.9), box(15, 19.4, 0, 0.6, 4.6, 1, 0.3))], ...AIR, { foot: 2, tilt: 4, turn: 0.22 }); },
  island: () => { const n = fbm(4, 2), rough = (f, k) => (x, y, z) => f(x, y, z) + n(x * 0.3 + z * 0.2, y * 0.3) * k; return paint([m("lilac", rough(lathe([[0.8, 3], [6, 10], [10, 16], [18, 22], [22, 26]], 0.4), 2.4)), m("moss", (x, y, z) => Math.max(ellipsoid(0, 26, 0, 23.4, 4.6, 14)(x, y, z), 24.4 - y)), m("bark", stick([-7, 28, 0], [-8.4, 36, 0], 1.7, 1.2)), m("blush", sphere(-9, 41, 0, 7), sphere(-14.4, 38, 1, 4.6), sphere(-3.6, 38.4, 1.4, 4.8), sphere(-7, 45.4, -1, 4.4)), m("cyan", (x, y, z) => Math.max(Math.abs(x - 9 - Math.sin(y * 0.6) * 0.3) - 1.9, Math.abs(z - 11.6) - 1, y - 27, 6 - y), ellipsoid(8, 28.4, 6, 5.4, 0.9, 5)), m("sand", box(9, 31, -3, 3.4, 3, 3, 0.2)), m("coral", (x, y, z) => Math.max(Math.abs(x - 9) * 0.8 + y - 38, 33.4 - y, Math.abs(z + 3) - 3.6))], ...AIR, { foot: 1, tilt: 14 }); },
  comet: () => { const g = canvas(...AIR), n = noise(3), C = ["#fffbe6", "#fff0a8", "#ffd25a", "#ff9279", "#e04bb0", "#9a48c4", "#6d2b99"], hx = 72, hy = 40; for (let y = 0; y < 56; y++) for (let x = 0; x < 96; x++) { const u = ((hx - x) * 0.88 + (hy - y) * 0.47), w = Math.abs((hx - x) * -0.47 + (hy - y) * 0.88); if (u < 0 || u > 78) continue; const wide = 7.6 * (1 - u / 82) + 1, v = (1 - w / wide) * (1.25 - u / 78) * (0.8 + 0.5 * n(u / 9, w / 1.6)); if (v > 0 && through(v, x, y)) g[y][x] = C[clamp(Math.floor((u / 78) * 6.4 + (w / wide) * 1.2), 0, 6)]; } const pts = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5 + 0.2, d = i % 2 ? 5 : 10.4; return [Math.cos(a) * d, Math.sin(a) * d]; }); const inside = (x, y) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; }; const body = canvas(24, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x - 11.5, 11.5 - y)) { const l = (-(x - 11.5) + (11.5 - y)) / 12; body[y][x] = l > 0.55 ? "#fffbe6" : l > 0.1 ? "#fff0a8" : l > -0.4 ? "#ffd25a" : "#eaa234"; } for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (!body[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => body[y + j]?.[x + i] && body[y + j][x + i] !== "line")) body[y][x] = "line"; stamp(g, body.map((r) => r.map((c) => (c === "line" ? "#5a2716" : c))), hx - 12, hy - 12); return g; },
};

// ---- The capsule machine in layers, 64 x 112, and what comes out of it ----
export const BIG = [64, 112];
const at = (parts, s) => parts.map((p) => ({ ...p, shape: (x, y, z) => p.shape(x / s, y / s, z / s) * s }));
const disc = (R, t, y = 12, z0 = 0) => (x, yy, z) => { const e = Math.hypot(x, yy - y) - R + 0.5, h = Math.abs(z - z0) - t + 0.5; return Math.min(Math.max(e, h), 0) + Math.hypot(Math.max(e, 0), Math.max(h, 0)) - 0.5; };
const globe = sphere(0, 29.4, 0, 12.2);
const STAND = [
  m("coral", lathe([[12.6, 0.6], [12.6, 2.4], [10.8, 3.6], [10.2, 16.4], [12, 18.4]], 0.6)), m("gold", lathe([[13, 2], [13, 3]], 0.5), lathe([[12.6, 17.8], [12.6, 19.8]], 0.6)),
  m("coal", box(0, 6, 9, 4.8, 3.2, 3, 0.8)), m("gold", cut(box(0, 6, 10, 5.8, 4.2, 1.4, 1), box(0, 6, 10, 4.6, 3, 4, 0.8))),
  m("gold", disc(3.8, 1, 13.4, 10.6)), m("coal", box(7, 13.6, 7.6, 0.5, 1.5, 2, 0.1)), m("gold", box(7, 13.6, 7.2, 1.6, 2.4, 1.6, 0.4)),
  m("night", (x, y, z) => Math.max(globe(x, y, z), 0)), m("gold", lathe([[5.6, 41], [6.4, 43]], 0.5), sphere(0, 46.6, 0, 2.2)), m("coral", lathe([[5.4, 43], [2, 45.4]], 0.5)),
];
export const machine = () => paint(at(STAND, 2.2), ...BIG, { foot: 4 });
/** Its handle: a bar that turns by an eighth from picture to picture. */
export const handle = (i) => paint([m("bronze", spin(box(0, 11, 2, 1.7, 7.4, 1.6, 0.6), (i * Math.PI) / 4, 0, 11)), m("gold", sphere(0, 11, 3, 2.6))], 22, 22, { foot: 0, tilt: 0 });
/** The light on the glass, laid over the capsules. */
export const glass = () => { const g = canvas(...BIG), G = RAMPS.glass, cx = 32, cy = 42.6, R = 26.4; for (let y = 0; y < 112; y++) for (let x = 0; x < 64; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > R - 2 && r <= R) g[y][x] = dy < -4 ? G[dx < 0 ? 3 : 2] : G[dx < 0 ? 2 : 1]; if (r > R - 7.4 && r < R - 4.6 && a > -2.9 && a < -2.1) g[y][x] = G[6]; if (r > R - 7 && r < R - 5 && a > -1.9 && a < -1.75) g[y][x] = G[6]; if (r > R - 6 && r < R - 4.4 && a > 0.35 && a < 0.9 && (x + y) % 2) g[y][x] = G[4]; } return g; };
const cup = (ramp, lid) => [m(ramp, (x, y, z) => Math.max(ellipsoid(0, 11, 0, 9.4, 10, 9.4)(x, y, z), y - 9.8)), m(lid, (x, y, z) => Math.max(ellipsoid(0, 11, 0, 9.4, 10.6, 9.4)(x, y, z), 10.4 - y)), m("gold", lathe([[9.6, 9.4], [9.6, 10.8]], 0.4))];
const half = (parts, up) => parts.map((p) => ({ ...p, shape: (x, y, z) => Math.max(p.shape(x, y, z), up ? 9 - y : y - 11.2) }));
/** Shut, its cup, its lid. A white one tells nothing about what is inside. */
export const capsule = (ramp, lid = "glass") => [cup(ramp, lid), half(cup(ramp, lid), false), half(cup(ramp, lid), true)].map((p) => paint(p, 32, 32, { foot: 4, tilt: 14 }));
/** The capsules in the globe, all alike. */
export const pellet = () => paint(at(cup("snow", "ivory"), 0.44), 11, 11, { foot: 1, tilt: 10 });

/** The machine on the shore of Home, with its capsules baked in. */
export const smallMachine = () => {
  const s = 1.16, W = 38, H = 62, foot = 2, balls = [[-6.6, 22.4, 8.6], [0, 21.4, 10.4], [6.6, 22.4, 8.6], [-3.4, 26.6, 11.6], [3.4, 26.6, 11.6], [0, 31, 12.4]].flatMap(([x, y, z]) => at(cup("snow", "ivory"), 0.27).map((p) => ({ ...p, shape: moved(p.shape, x, y - 2, z) })));
  const g = paint(at([...STAND, m("bronze", box(0, 13.4, 12.4, 1.2, 4.6, 1, 0.4)), ...balls], s), W, H, { foot }), G = RAMPS.glass, cx = W / 2, cy = H - foot - 29.4 * s * Math.cos(12 * Math.PI / 180), R = 12.2 * s;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > R - 1 && r <= R + 0.3) g[y][x] = dy < 0 ? G[3] : G[2]; if (r > R - 4 && r < R - 2.4 && a > -2.8 && a < -2.1) g[y][x] = G[6]; }
  return g;
};

// ---- What flies when something is won, 9 x 9, three of each ----
const BITS = {
  petals: ["rose", "blush", "magenta", ".........|...kkk...|..k554k..|.k55443k.|.k54433k.|..k432k..|...k2k...|....k....|........."],
  fireflies: ["sun", "sun", "moss", ".........|....4....|..4.5.4..|...566...|.4566654.|...566...|..4.5.4..|....4....|........."],
  leaves: ["pumpkin", "coral", "gold", ".....kkk.|...kk54k.|..k5534k.|.k55243k.|.k5243k..|.k243k...|.k2kk....|k2k......|kk......."],
  snowflakes: ["snow", "sky", "snow", "....5....|.5..5..5.|..5.5.5..|...565...|555666555|...565...|..5.5.5..|.5..5..5.|....5...."],
  sparks: ["gold", "pumpkin", "sun", "....4....|....5....|...454...|..45654..|456666654|..45654..|...454...|....5....|....4...."],
  crystals: ["cyan", "lilac", "magenta", "....k....|...k5k...|..k554k..|.k55443k.|.k55433k.|.k54433k.|..k432k..|...k3k...|....k...."],
  stars: ["gold", "sun", "lilac", "....k....|...k5k...|kkkk5kkkk|k5555444k|.k55544k.|..k5444k.|.k54443k.|.k44k33k.|.kkk.kkk."],
};
const side = (items) => { const h = Math.max(...items.map((g) => g.length)), g = canvas(items.reduce((n, i) => n + i[0].length, 0), h); let x = 0; for (const i of items) { stamp(g, i, x, 0); x += i[0].length; } return g; };
const under = (rows) => { const g = canvas(Math.max(...rows.map((r) => r[0].length)), rows.reduce((n, r) => n + r.length, 0)); let y = 0; for (const r of rows) { stamp(g, r, 0, y); y += r.length; } return g; };
export const NAMES = { friends: Object.keys(FRIENDS), things: Object.keys(THINGS), skies: Object.keys(SKIES), bursts: Object.keys(BITS) };
/** Every sheet by its file name. */
export const sheets = () => ({
  friends: under([false, true].map((shut) => side(NAMES.friends.map((f) => friend(FRIENDS[f], shut))))),
  things: side(NAMES.things.map(thing)),
  skies: side(NAMES.skies.map((s) => SKIES[s]())),
  bursts: under(Object.values(BITS).map((b) => side(b.slice(0, 3).map((ramp) => b[3].split("|").map((r) => [...r].map((c) => (c === "." ? null : c === "k" ? INK.soft : RAMPS[ramp][+c]))))))),
  // Stand, glass, one capsule of the globe; the handle in four positions.
  machine: side([machine(), glass(), pellet()]),
  handle: side([0, 1, 2, 3].map(handle)),
  shore: smallMachine(),
  // White, then one colour for each kind of prize; below them the cup and the lid.
  capsules: side([["snow", "ivory"], ["sky"], ["jade"], ["violet"], ["gold"]].map(([ramp, lid]) => under(capsule(ramp, lid)))),
});
