import { box, blend, cut, ellipsoid, lathe, sphere, stick, union } from "./sdf.mjs";
import { bake, rng, trim } from "./lib.mjs";

const wavy = (f, k, amount, phase) => (x, y, z) => { const a = Math.atan2(z, x), s = 1 + amount * Math.sin(a * k + phase + y * 0.9); return f(x / s, y, z / s); };
const part = (material, shape) => ({ material, shape });
/** Cells without their empty margin, so that a thing's last row is its foot. */
const made = (parts, w, h, options = {}) => trim(bake(parts, { w, h, foot: 2, tilt: 14, ss: 3, light: [-0.6, 0.62, 0.5], ...options }));

// materials of trees: 0 leaves, 1 trunk, 2 fruit or snow
export function fir(h, seed = 1) {
  const r = rng(seed), layers = Math.max(3, Math.round(h / 9)), parts = [part(1, lathe([[h * 0.045 + 0.4, -1], [h * 0.03 + 0.3, h * 0.3]], 0.1))];
  for (let i = 0; i < layers; i++) {
    const u = i / layers, y = h * (0.1 + u * 0.72), wide = h * 0.27 * (1 - u) ** 0.85 + h * 0.035, tall = (h * 1.08) / layers + h * 0.06;
    parts.push(part(0, wavy(lathe([[wide, y - h * 0.02], [wide * 0.52, y + tall * 0.42], [0.15, y + tall * 1.12]], h > 30 ? 0.35 : 0.1), 7 + (i % 3), h > 20 ? 0.13 : 0.08, r() * 6)));
  }
  return made(parts, Math.ceil(h * 0.78) + 6, Math.ceil(h * 1.12) + 8, { tilt: 10 });
}
export function leafy(h, seed = 1) {
  const r = rng(seed), R = h * 0.3, balls = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + r(), d = i ? R * (0.45 + 0.35 * r()) : 0; return sphere(Math.cos(a) * d, h * 0.62 + (i ? (r() - 0.35) * R * 0.95 : R * 0.35), Math.sin(a) * d * 0.8, R * (0.5 + 0.22 * r())); });
  return made([part(1, union(lathe([[h * 0.07 + 0.3, -1], [h * 0.045 + 0.2, h * 0.5]], 0.1), stick([0, h * 0.32, 0], [h * 0.14, h * 0.52, 0], h * 0.03 + 0.2))), part(0, blend(h * 0.03, ...balls))], Math.ceil(h * 0.95) + 6, Math.ceil(h * 1.1) + 8);
}
export const bush = (s, seed = 1) => { const r = rng(seed); return made([part(0, blend(0.5, ...Array.from({ length: 5 }, (_, i) => sphere((i - 2) * s * 0.42, s * (0.3 + 0.25 * r()), (r() - 0.5) * s * 0.5, s * (0.38 + 0.2 * r())))))], s * 3 + 6, s * 2 + 6); };
// 0 stone, 1 moss
export const rock = (s, seed = 1) => { const r = rng(seed), cuts = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + r(), t = 0.3 + r() * 0.9, n = [Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t)], d = s * (0.62 + r() * 0.22); return (x, y, z) => d - (n[0] * x + n[1] * (y - s * 0.3) + n[2] * z); }); return made([part(0, cut(ellipsoid(0, s * 0.3, 0, s, s * 0.85, s * 0.9), ...cuts))], s * 3 + 6, s * 2 + 6); };
export const post = () => made([part(0, union(lathe([[1.5, -1], [1.5, 0.8], [0.7, 1.4], [0.7, 11]], 0.1), box(0, 11, 0, 2.6, 0.5, 0.6, 0.1))), part(1, sphere(0, 8.2, 0, 1.9)), part(0, lathe([[2.4, 9.8], [0.3, 12]], 0.1))], 14, 20);
/** A cottage: 0 wall, 1 roof, 2 lit window, 3 door and beams. */
export const cottage = (s = 1, turn = 0.5) => made([
  part(0, box(0, 5 * s, 0, 8 * s, 5 * s, 6 * s, 0.1)),
  part(1, (x, y, z) => { const d = (Math.abs(z) * 0.78 + (y - 14.4 * s) * 0.62); return Math.max(d, -(y - 9 * s), Math.abs(x) - 9.4 * s); }),
  part(3, box(5 * s, 14 * s, -1 * s, 1.3 * s, 4 * s, 1.3 * s, 0.1)),
  part(3, box(-3.4 * s, 3 * s, 6 * s, 1.6 * s, 3 * s, 0.5, 0.1)), part(2, box(3 * s, 5.4 * s, 6 * s, 1.7 * s, 1.5 * s, 0.5, 0.1)), part(2, box(8 * s, 5.6 * s, 0, 0.5, 1.5 * s, 1.7 * s, 0.1)),
], Math.ceil(28 * s), Math.ceil(28 * s), { turn, tilt: 18 });
/** A windmill: 0 wall, 1 roof, 2 window, 3 sails. */
export const windmill = (s = 1, angle = 0.4) => made([
  part(0, lathe([[6.4 * s, -1], [4.4 * s, 20 * s]], 0.2)), part(1, lathe([[5.4 * s, 20 * s], [0.2, 27 * s]], 0.2)), part(2, box(-0.6 * s, 12 * s, 5.2 * s, 1.1 * s, 1.4 * s, 0.8, 0.2)), part(3, box(0.4, 2.6 * s, 6.2 * s, 1.7 * s, 3 * s, 0.6, 0.1)),
  part(3, sphere(0, 21 * s, 6.6 * s, 1.2 * s)), ...[0, 1, 2, 3].map((i) => part(3, box(0, 21 * s, 7 * s, 0.35, 12.5 * s, 0.35, 0.05, 0, angle + (i * Math.PI) / 2))),
  ...[0, 1, 2, 3].map((i) => { const a = angle + (i * Math.PI) / 2; return part(4, box(Math.sin(a) * 7.6 * s + Math.cos(a) * 1.6 * s, 21 * s + Math.cos(a) * 7.6 * s - Math.sin(a) * 1.6 * s, 7 * s, 1.4 * s, 4.8 * s, 0.25, 0.05, 0, a)); }),
], Math.ceil(34 * s), Math.ceil(42 * s), { tilt: 8 });

/** The castle of the last trial: 0 stone, 1 roof, 2 lit window, 3 gold, 4 banner, 5 gate. */
export function castle() {
  const parts = [], add = (material, shape) => parts.push(part(material, shape));
  const crown = (x, z, r, y, h) => cut(lathe([[r, y], [r, y + h]], 0.15, x, z), lathe([[r - 1.4, y + h * 0.35], [r - 1.4, y + h + 3]], 0.05, x, z), ...[0, 1, 2, 3].map((i) => box(x, y + h, z, 0.75, h * 0.45, r + 2, 0.02, (i * Math.PI) / 4)));
  function tower(x, z, r, y0, top, roof, windows = []) {
    add(0, lathe([[r + 0.5, y0], [r, y0 + 5], [r, top]], 0.1, x, z));
    add(0, lathe([[r, top - 3], [r + 1.4, top - 0.6], [r + 1.4, top + 0.8]], 0.1, x, z));
    if (roof) {
      add(1, lathe([[r + 2.0, top + 1], [r * 0.62, top + roof * 0.45], [r * 0.24, top + roof * 0.8], [0.15, top + roof]], 0.15, x, z));
      add(3, sphere(x, top + roof + 0.7, z, 0.9));
      add(3, box(x, top + roof + 3, z, 0.5, 2.6, 0.4, 0.05));
      add(4, box(x + 2.6, top + roof + 4.2, z, 2.4, 1.1, 0.3, 0.05));
    } else add(0, crown(x, z, r + 1.4, top + 0.6, 3));
    for (const [dx, y] of windows) { const zz = Math.sqrt(Math.max(0, r * r - dx * dx)); add(2, box(x + dx, y, z + zz, 0.95, 1.6, 0.5, 0.2)); }
  }
  tower(0, -6, 8.5, 0, 50, 24, [[-3, 41], [3, 41], [0, 31]]);
  tower(9.5, -2, 3.6, 36, 52, 15, [[0, 46]]);
  tower(-17, 0, 6, 0, 33, 17, [[-1, 25], [2, 15]]);
  tower(19, 0, 6.6, 0, 38, 19, [[-2, 30], [1.5, 20]]);
  tower(-31, 4, 5, 0, 22, 0, [[0, 15]]);
  tower(33, 4, 5, 0, 24, 14, [[-1, 16]]);
  const wall = (x0, x1, z, top) => { add(0, box((x0 + x1) / 2, top / 2, z, (x1 - x0) / 2, top / 2, 2, 0.1)); for (let x = x0 + 1.6; x < x1 - 1; x += 3.4) add(0, box(x, top + 1.1, z + 1.2, 1.05, 1.3, 0.8, 0.05)); };
  wall(-31, -17, 5, 14); wall(-17, 19, 6, 18); wall(19, 33, 5, 15);
  // gate house
  add(0, box(0, 13, 8, 6.4, 13, 3, 0.2));
  for (let x = -5; x <= 5; x += 3.35) add(0, box(x, 27.2, 10, 1.05, 1.4, 0.9, 0.05));
  add(5, union(box(0, 5, 11, 3.2, 5, 0.6, 0.1), sphere(0, 10, 8.4, 3.3)));
  add(2, box(-3.4, 20, 11, 0.8, 1.4, 0.4, 0.1)); add(2, box(3.4, 20, 11, 0.8, 1.4, 0.4, 0.1));
  return trim(bake(parts, { w: 88, h: 96, foot: 5, tilt: 9, ss: 3, light: [-0.62, 0.6, 0.55] }));
}
/** 0 cap, 1 stem, 2 light under the cap. */
export const mushroom = (h, seed = 1) => { const lean = (rng(seed)() - 0.5) * h * 0.2; return made([part(1, stick([0, -1, 0], [lean, h * 0.6, 0], h * 0.13 + 0.4, h * 0.1 + 0.3)), part(0, cut(ellipsoid(lean, h * 0.6, 0, h * 0.52, h * 0.44, h * 0.5), box(lean, h * 0.3, 0, h, h * 0.32, h, 0.1))), part(1, sphere(lean - h * 0.2, h * 0.88, h * 0.32, h * 0.09)), part(1, sphere(lean + h * 0.2, h * 0.76, h * 0.4, h * 0.1)), part(2, ellipsoid(lean, h * 0.6, 0, h * 0.4, h * 0.05, h * 0.38))], Math.ceil(h * 1.4) + 6, Math.ceil(h * 1.2) + 6); };
/** A cluster of crystals. */
export const shard = (h, seed = 1) => { const r = rng(seed); return made(Array.from({ length: 5 }, (_, i) => { const a = (i - 2) * 0.3 + (r() - 0.5) * 0.12, H = h * (i === 2 ? 1 : 0.45 + r() * 0.35), w = h * 0.13, c = Math.cos(a), s = Math.sin(a); return part(0, (x, y, z) => { const X = c * (x - (i - 2) * w * 0.9) - s * y, Y = s * (x - (i - 2) * w * 0.9) + c * y, q = Math.max(Math.abs(X) * 0.87 + Math.abs(z) * 0.5, Math.abs(z)); return Math.max(q - w, q * 0.8 + Y - H, -Y - 1); }); }), Math.ceil(h * 1.3) + 6, Math.ceil(h * 1.1) + 8); };
