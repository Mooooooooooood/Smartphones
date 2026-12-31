import { TIMES } from "./palettes.mjs";
import { canvas, clamp, crop, dress, fbm, mix, noise, ridged, rng, smooth, stamp, tidy, tone } from "./lib.mjs";
import { terrain } from "./terrain.mjs";
import { bush, castle, fir, post, rock } from "./props.mjs";

const step = (ramp, l, cuts) => { let i = 0; while (i < cuts.length && l > cuts[i]) i++; return ramp[Math.min(i, ramp.length - 1)]; };
const LAMP = ["#ffb84a", "#ffd25a", "#ffe89a", "#fff6cc", "#fffbe6", "#ffffff"];
const GOLD = ["#8a4418", "#c0711f", "#eaa234", "#ffd25a", "#fff0a8", "#fffbe6"], BANNER = ["#6e1840", "#a02448", "#d23a50", "#f0605a", "#ff9070", "#ffb890"];
const once = (f) => { const seen = new Map(); return (...a) => { const k = a.join(); if (!seen.has(k)) seen.set(k, f(...a)); return seen.get(k); }; };
const firs = once(fir), rocks = once(rock), bushes = once(bush), fort = once(castle), lantern = once(post);

export function sky(P, W, H, bottom, { moonAt = [P.moonAt[0] * W, P.moonAt[1] * H], seed = 3 } = {}) {
  const out = canvas(W, H), r = rng(seed), [mx, my] = moonAt, mr = P.moonAt[2];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y][x] = tone(P.sky, (y / bottom) ** 1.15 + 0.32 * Math.exp(-Math.max(0, Math.hypot(x - mx, y - my) - mr) / 11), x, y);
  if (P.star) for (let i = 0; i < W * 0.8; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() ** 1.5 * bottom * 0.85), b = r();
    if (Math.hypot(x - mx, y - my) < mr + 9) continue;
    out[y][x] = P.star[b > 0.9 ? 2 : b > 0.55 ? 1 : 0];
    if (b > 0.965) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (out[y + j]?.[x + i]) out[y + j][x + i] = P.star[0];
  }
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (Math.hypot(x + 0.5, y + 0.5) <= mr) {
    const d = Math.hypot(x + mr * 0.3, y + mr * 0.3) / mr; let c = d < 0.55 ? P.moon[1] : d < 1.12 ? P.moon[0] : P.moon[2];
    if (P.star) for (const [cx, cy, cr] of [[3, -4, 2.6], [-4, 3, 2], [4, 5, 1.7], [-3, -6, 1.2]]) if (Math.hypot(x - cx, y - cy) < cr) c = P.moon[Math.hypot(x - cx - 0.8, y - cy - 0.8) < cr - 0.7 ? 2 : 3];
    const X = Math.round(mx + x), Y = Math.round(my + y); if (out[Y]?.[X]) out[Y][X] = c;
  }
  return out;
}

/** A cloud: a heap of balls on a flat base, lit from above. */
export function cloud(P, w, seed, tones = 5) {
  const r = rng(seed), size = w / 2.4, h = Math.ceil(size * 0.9), g = canvas(w, h);
  const balls = Array.from({ length: Math.round(size / 2.4) + 3 }, () => { const u = r() * 2 - 1; return [w / 2 + u * size, (1 - u * u) * size * (0.1 + r() * 0.28) + 1, size * (0.1 + (1 - u * u) * 0.2 * (0.6 + r()))]; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = null;
    for (const [bx, by, br] of balls) { const dx = x - bx, dy = y - (h - 1 - by); if (dx * dx + dy * dy * 1.35 < br * br) best = Math.max(best ?? -9, (-dy * 0.8 - dx * 0.35) / br); }
    if (best !== null) g[y][x] = P.cloud[clamp(Math.floor(clamp(best * 0.5 + 0.23 + (h - y) / size * 0.5, 0, 1) * 5), 0, tones - 1)];
  }
  return g;
}

/** The flags of a castle, waving in four frames, cut out of its cells (material 4). */
function flags(cells, ramp) {
  const at = []; cells.forEach((r, y) => r.forEach((c, x) => c?.m === 4 && at.push([x, y, c.t])));
  const free = [...at], packs = [];
  while (free.length) { const pack = [free.pop()]; for (const p of pack) for (let i = free.length - 1; i >= 0; i--) if (Math.abs(free[i][0] - p[0]) < 2 && Math.abs(free[i][1] - p[1]) < 2) pack.push(...free.splice(i, 1)); packs.push(pack); }
  return [0, 1, 2, 3].map((f) => { const g = canvas(cells[0].length, cells.length); packs.forEach((pack, k) => { const x0 = Math.min(...pack.map((p) => p[0])); for (const [x, y, t] of pack) { const d = x - x0, Y = y + Math.round(Math.sin(d * 0.9 - (f + k) * (Math.PI / 2)) * Math.min(1, d * 0.45)); if (g[Y]) g[Y][x] = ramp[Math.min(5, t + (Y === y ? 0 : -1) + 1)]; } }); return g; });
}

/** Home: a lake below the castle at `cx`, mountains behind it, as layers from back to front. `x` 102 to 297 shows on every phone. */
export function home(P, cx = 226) {
  const W = 400, H = 340, UP = 60, lake = 163 + UP, shoreline = 203 + UP, r = rng(8), back = canvas(W, H), shore = canvas(W, H);
  const crest = ridged(5, 4), rough = fbm(9, 3), wob = noise(12), sun = [102 + P.moonAt[0] * 195, P.moonAt[1] * 240 + UP * 0.8];
  const peaks = [[28, 30, 82, 78], [92, 44, 66, 62], [146, 26, 92, 84], [205, 40, 50, 58], [266, 24, 86, 80], [322, 46, 70, 66], [376, 28, 96, 86]];
  const height = (x, z) => {
    let m = 0;
    for (const [px, pz, ph, pr] of peaks) { const dx = x - px, dz = (z - pz) * 1.25, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz); m = Math.max(m, ph * (1 - d / (pr * (1 + 0.34 * wob(a * 2.6 + px, d * 0.02) + 0.16 * wob(a * 6 + px * 3, d * 0.05))))); }
    m = Math.max(0, m) * (1 + 0.3 * (crest(x / 26, z / 22) - 0.45));
    const hill = (0.55 + 0.5 * rough(x / 46, z / 34)) * 15 * smooth(50, 90, z) * (1 - smooth(108, 128, z));
    const cliff = 9 * smooth(56, 42, Math.hypot(x - cx, (z - 104) * 3) + wob(x * 0.09, z * 0.2) * 5);
    return Math.max(m, hill, cliff);
  };
  const things = [];
  for (let z = 84; z < 126; z += 2.4) for (let x = -4; x < W + 4; x += 4.6) {
    const X = x + r() * 4, Z = z + r() * 2, near = smooth(84, 124, Z);
    if (Math.abs(X - cx) < 46 - Math.max(0, 112 - Z) * 0.2 && Z > 100) continue;
    if (rough(X / 30, Z / 24) < -0.12 - near * 0.2) continue;
    const h = [9, 12, 16][Math.min(2, Math.floor(r() * (1.4 + near * 1.6)))], C = P.tree[near > 0.55 ? 1 : 0];
    things.push({ x: X, z: Z, art: dress(firs(h, Math.floor(r() * 3) + h), [[C[0], C[0], C[1], C[1], C[2], C[2]], [C[0]]]), shadow: 3 });
  }
  terrain(back, { depth: 128, y0: 120 + UP, height, seed: 4, things, ground: (x, z, h, l, up) => {
    if (Math.hypot(x - cx, (z - 104) * 3) < 58 && h > 1.5 && z > 92) return up > 0.8 ? step([P.tree[1][0], P.tree[1][1], P.tree[1][2]], l, [0.45, 0.72]) : step(P.stone, l, [0.14, 0.3, 0.5, 0.75]);
    if (z > 78 && h < 26) return step(P.tree[z > 104 ? 1 : 0], l, [0.45, 0.76]);
    if (h > 44 + rough(x / 7, z / 7) * 9) return step([P.far[1], P.far[0], P.far[2], P.far[3], P.cloud[4]], l, [0.16, 0.34, 0.52, 0.74]);
    return step([P.near[1], P.near[0], P.near[2], P.far[2]], l, [0.2, 0.42, 0.7]);
  } });
  tidy(back, 1);
  const cells = fort(), X = cx - (cells[0].length >> 1), Y = lake - 8 - cells.length;
  stamp(back, dress(cells.map((q) => q.map((c) => (c?.m === 4 ? null : c))), [P.stone, P.roof, LAMP, GOLD, BANNER, Array(6).fill(P.stone[0])]), X, Y);
  // the lake shows the picture above it upside down, darker and rippled; four frames of ripples
  const heaven = sky(P, W, H, lake + 4, { moonAt: sun }), above = back.map((q, y) => q.map((c, x) => c ?? heaven[y][x]));
  const deep = shoreline + 9 - lake, streaks = Array.from({ length: 70 }, () => [Math.floor(r() * W), 1 + Math.floor(r() * 40), 3 + Math.floor(r() * 9)]), glints = Array.from({ length: 34 }, () => { const y = Math.floor(r() ** 0.8 * 40); return [Math.round(sun[0] + (r() * 2 - 1) * (4 + y * 0.5)), y, 2 + Math.floor(r() * (2 + y * 0.18)), r()]; });
  const water = [0, 1, 2, 3].map((f) => {
    const g = canvas(W, deep), turn = (f * Math.PI) / 2;
    for (let y = 0; y < deep; y++) for (let x = 0; x < W; x++) g[y][x] = mix(above[clamp(lake - 1 - Math.round(y * 1.5), 0, H - 1)][clamp(x + Math.round(Math.sin(y * 1.9 + turn) * (0.4 + y * 0.07)), 0, W - 1)], P.water[0], 0.48);
    for (const [x, y, l] of streaks) for (let k = 0; k < l; k++) if (g[y]?.[x + k + [0, 1, 2, 1][f]]) g[y][x + k + [0, 1, 2, 1][f]] = P.water[1];
    for (const [x, y, l, b] of glints) if ((Math.floor(b * 4) + f) % 4) for (let k = 0; k < l; k++) if (g[y]?.[x + k]) g[y][x + k] = P.water[(b * 97 + k + f) % 2 < 0.9 ? 3 : 2];
    return g;
  });
  // the near shore: grass with a small rise for the hero
  const G = P.ground, near = fbm(41, 3), blades = noise(17);
  const bank = (x, z) => 5 * smooth(0, 9, z) + near(x / 44, z / 30) * 5 * smooth(2, 22, z) * (1 - smooth(60, 110, z)) + 6 * Math.exp(-(((x - 152) / 38) ** 2)) * smooth(0, 14, z);
  const big = [[96, 26, 92, 5], [112, 14, 44, 2], [84, 12, 60, 3], [306, 28, 104, 5], [290, 13, 52, 2], [318, 12, 64, 3], [40, 20, 76, 7], [18, 12, 48, 2], [352, 18, 72, 7], [384, 12, 50, 3]].map(([x, z, h, s]) => ({ x, z, art: dress(firs(h, s), [[P.tree[2][0], P.tree[2][0], P.tree[2][1], P.tree[2][1], P.tree[2][2], mix(P.tree[2][2], G[4], 0.35)], [G[0], G[1]]]), shadow: Math.round(h * 0.42), sink: 2 }));
  const small = [[186, 18, 5], [262, 24, 7], [246, 16, 4], [122, 34, 4], [214, 40, 6]].map(([x, z, s]) => ({ x, z, art: dress(rocks(s, s), [[G[0], P.stone[1], P.stone[2], P.stone[3], P.stone[4], P.stone[5]]]), shadow: s + 2 }));
  const shrubs = [[270, 14, 5], [138, 12, 3], [196, 34, 4], [232, 30, 5], [66, 26, 5]].map(([x, z, s]) => ({ x, z, art: dress(bushes(s, s), [G]), shadow: s * 2 }));
  const lamp = { x: 252, z: 30, art: dress(lantern(), [[G[0], P.stone[0], P.stone[1], P.stone[2], P.stone[3], P.stone[4]], LAMP]), shadow: 5 };
  const land = terrain(shore, { depth: 178, y0: shoreline, dz: 0.5, height: bank, seed: 6, things: [...big, ...small, ...shrubs, lamp], ground: (x, z, h, l) => {
    if (h < 1.1 + blades(x * 0.4, z) * 0.8) return null;
    if (z < 9 && blades(x * 1.7, 3) > 0.1) return G[5];
    return step(G.slice(1), l - Math.min(0.24, z * 0.0035) + blades(x * 0.24, z * 0.5) * 0.1, [0.3, 0.42, 0.55, 0.8]);
  } });
  for (let i = 0; i < 70; i++) { const x = Math.floor(r() * W), y = shoreline + 9 + Math.floor(r() * 60), c = ["#ffd25a", "#ff9fb0", "#fff6da"][i % 3]; if (G.includes(shore[y]?.[x])) shore[y][x] = c; }
  return { size: [W, H], sky: heaven, back, water: { frames: water, at: [0, lake] }, flags: { frames: flags(cells, BANNER).map((g) => crop(g, 0, 0, cells[0].length, 60)), at: [X, Y] }, shore, hero: land.at(152, 22), lamp: [lamp.x, land.at(lamp.x, lamp.z)[1] - 9] };
}
export { TIMES };
