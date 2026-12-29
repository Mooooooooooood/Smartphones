import { canvas, crop, dress, fbm, mix, noise, ridged, rng, smooth, tidy } from "./lib.mjs";
import { terrain } from "./terrain.mjs";
import { sky } from "./scenes.mjs";
import { bush, cottage, fir, leafy, mushroom, post, rock, shard, windmill } from "./props.mjs";

const step = (ramp, l, cuts) => { let i = 0; while (i < cuts.length && l > cuts[i]) i++; return ramp[Math.min(i, ramp.length - 1)]; };
const once = (f) => { const seen = new Map(); return (...a) => { const k = a.join(); if (!seen.has(k)) seen.set(k, f(...a)); return seen.get(k); }; };
const A = { fir: once(fir), leafy: once(leafy), bush: once(bush), rock: once(rock), cottage: once(cottage), windmill: once(windmill), post: once(post), mushroom: once(mushroom), shard: once(shard) };
const LAMP = ["#ffb84a", "#ffd25a", "#ffe89a", "#fff6cc", "#fffbe6", "#ffffff"], WOOD = ["#2a1a34", "#46283c", "#6d4244", "#9a6650", "#c89467", "#e8c596"];

/** Colours of each world: sky from top to horizon, far and near hills, ground, leaves, stone, water, path. */
export const WORLDS = {
  meadow: { sky: ["#3f86dc", "#5a9de8", "#7ab4f0", "#9ccaf6", "#bfe0f8", "#e2f2f4"], cloud: ["#8fb2dc", "#bcd4ee", "#dcebf8", "#f4faff", "#ffffff"], moon: ["#fff6c0", "#fffbe6", "#ffe48a", "#fff6c0"], moonAt: [0.74, 0.24, 9],
    far: ["#7fa9c8", "#6a94b8", "#9cc2d4", "#c4e0e0"], near: ["#5f9f8c", "#4c8a7c", "#7dbb98", "#a4d4a4"], ground: ["#2c6b4a", "#3d8650", "#55a357", "#74bd5e", "#98d16a", "#c4e67e"], leaf: ["#17503f", "#22684a", "#358552", "#54a558", "#84c662", "#bce57a"], stone: ["#4f5a80", "#6d7ba0", "#92a2c0", "#bac8da", "#dfe8f0", "#ffffff"],
    water: ["#3f86d0", "#5aa4e4", "#8fcaf4", "#e2f6ff"], path: ["#a8794c", "#d0a468", "#e8c78c", "#f6dfae"], roof: ["#7a2648", "#b03c50", "#d8584e", "#f07c5c", "#ffa876", "#ffd2a0"], peaks: [[30, 14, 30, 90], [110, 4, 24, 70], [200, 10, 34, 96], [268, 20, 26, 70]], soft: true, tree: "leafy" },
  forest: { sky: ["#160f33", "#241748", "#38205c", "#542c72", "#7a3d86", "#a85a92"], cloud: ["#3a2560", "#55347a", "#7a4a92", "#a468a8", "#d090b8"], moon: ["#f4e6ff", "#ffffff", "#cbb0ec", "#b096d8"], moonAt: [0.26, 0.3, 11], star: ["#8a7cc4", "#cbbcf4", "#ffffff"],
    far: ["#3c2a62", "#2e2050", "#4c3678", "#68488e"], near: ["#2a2b5a", "#212148", "#343a6e", "#445084"], ground: ["#142a3c", "#1a3a48", "#225054", "#2f6a5e", "#458868", "#74b07c"], leaf: ["#0d1f33", "#123044", "#194856", "#246462", "#3b8670", "#74b88c"], stone: ["#2a2850", "#3e3c6c", "#5a588c", "#7e7cae", "#aaa8cc", "#dcd8ee"],
    water: ["#2a3f86", "#3c5ca8", "#6b8cd0", "#c0d4ff"], path: ["#4a3f66", "#665884", "#8878a4", "#ac9cc0"], roof: ["#3a1a50", "#5a2a6a", "#7c3e84", "#a0589c", "#c87cb4", "#ecb0cc"], peaks: [[20, 10, 40, 74], [92, 20, 30, 60], [168, 6, 46, 80], [250, 16, 38, 76]], tree: "fir", glow: true },
  autumn: { sky: ["#6a4a90", "#94609c", "#c07c9c", "#e69c90", "#f8bf8c", "#ffe0a6"], cloud: ["#a86c94", "#cf8c9c", "#efb0a0", "#ffd2b0", "#fff0d0"], moon: ["#fff0b8", "#fffbe6", "#ffdc80", "#fff0b8"], moonAt: [0.3, 0.42, 10],
    far: ["#9a6a94", "#83588a", "#b8839c", "#dca49c"], near: ["#8a5470", "#724464", "#a86a74", "#c98876"], ground: ["#5c4030", "#7a5434", "#9a6e3a", "#bc8c44", "#d8ac56", "#f0ce78"], leaf: ["#6a2438", "#93323a", "#c04e38", "#e2763c", "#f6a24c", "#ffd078"], stone: ["#4e4668", "#6c6284", "#9086a2", "#b6acbe", "#dcd2d8", "#fbf2ec"],
    water: ["#4a7ab0", "#669ac8", "#9cc6e0", "#f0fbff"], path: ["#7e5a4e", "#a87e60", "#cca67c", "#e8caa0"], roof: ["#5a2440", "#84344a", "#ae4c4c", "#d66c50", "#f49664", "#ffc890"], peaks: [[36, 12, 44, 84], [120, 6, 34, 70], [206, 14, 50, 88], [276, 8, 40, 70]], tree: "leafy" },
  snow: { sky: ["#16264e", "#234070", "#365f94", "#5a86b4", "#8cb0cc", "#c4dade"], cloud: ["#5f82b0", "#86a6cc", "#b0cae2", "#d8e8f4", "#ffffff"], moon: ["#fdfdf0", "#ffffff", "#d8e4f0", "#c4d6ea"], moonAt: [0.7, 0.26, 9], star: ["#7a9cc8", "#c4dcf4", "#ffffff"],
    far: ["#5f84ac", "#4c7098", "#86a8c8", "#bcd4e6"], near: ["#4a6c98", "#3a5880", "#6a8eb6", "#9cbcd8"], ground: ["#7e9cc4", "#9cb8d8", "#bcd2e8", "#d8e6f4", "#eef6fc", "#ffffff"], leaf: ["#12304a", "#1a4658", "#2a6468", "#4a8a80", "#a4ccd4", "#f0f8fc"], stone: ["#3a4a76", "#566a98", "#7e92bc", "#aabcd8", "#d6e2f0", "#ffffff"],
    water: ["#4c8cc4", "#74b0dc", "#aed8f0", "#ffffff"], path: ["#7c88b0", "#a0acca", "#c2cce0", "#e0e6f0"], roof: ["#33386e", "#4c5490", "#6c78b2", "#94a4d2", "#c4d2ec", "#ffffff"], peaks: [[24, 12, 66, 72], [96, 22, 52, 58], [176, 6, 78, 82], [252, 18, 62, 70]], white: true, tree: "fir" },
  // three places only the strongest rivals call home
  citadel: { sky: ["#1c0a1e", "#3a1028", "#661a30", "#983036", "#cc5438", "#f48c4a"], cloud: ["#3a1430", "#5c1e38", "#8a3040", "#b84c44", "#e07850"], moon: ["#ffe0a0", "#fff4d0", "#ffb868", "#f09850"], moonAt: [0.5, 0.42, 13],
    far: ["#5a1c30", "#40142a", "#7c2a38", "#a84440"], near: ["#3a1428", "#2a0e20", "#541e30", "#74303a"], ground: ["#1c0c1c", "#2c1424", "#40202e", "#583038", "#744444", "#986050"], leaf: ["#2a0c1c", "#4c1426", "#7a1e30", "#a83038", "#d85444", "#ff9068"], stone: ["#241426", "#3a2434", "#563a44", "#785454", "#a07868", "#d0a888"],
    water: ["#c03818", "#f06a20", "#ffb040", "#fff0a0"], path: ["#4a2834", "#6c4040", "#90605a", "#b48874"], roof: ["#3a0b18", "#661422", "#94242c", "#c03c34", "#e86844", "#ffa868"], peaks: [[16, 12, 60, 58], [70, 24, 36, 44], [214, 22, 40, 46], [268, 10, 68, 60]], tree: "shard" },
  crystal: { sky: ["#07071c", "#100e34", "#1c1a54", "#2c3078", "#3c5498", "#5a8cb4"], cloud: ["#1c1c50", "#2c3474", "#40589a", "#6088b8", "#90bcd4"], moon: ["#d8fff8", "#ffffff", "#8ce4e8", "#70c0d4"], moonAt: [0.5, 0.36, 12], star: ["#6078c0", "#a8e0f0", "#ffffff"],
    far: ["#2a2c6c", "#1e2054", "#3c4488", "#5870ac"], near: ["#201c50", "#16143c", "#302c6a", "#443f86"], ground: ["#100e2c", "#1a1840", "#262456", "#36346e", "#4c4c8c", "#7078b4"], leaf: ["#122a5c", "#1c4c84", "#2c7cac", "#4cb4cc", "#8ce8e8", "#e0ffff"], stone: ["#1c1a40", "#2e2c5c", "#48487c", "#6a6ca0", "#989cc8", "#d4d8f4"],
    water: ["#1c5c8c", "#2c8cb4", "#5cc8d8", "#c8fff8"], path: ["#34346c", "#4c4e8c", "#6c70ac", "#969ccc"], roof: ["#241450", "#3a2074", "#543498", "#7450bc", "#9c78dc", "#ccb0f8"], peaks: [[20, 10, 70, 60], [84, 24, 40, 44], [206, 24, 44, 44], [266, 10, 74, 62]], tree: "shard", glow: true },
  stones: { sky: ["#0c1030", "#161c4a", "#242c68", "#383f88", "#5458a4", "#7c78bc"], cloud: ["#28306c", "#3c4488", "#5a60a4", "#8084bc", "#acacd4"], moon: ["#fff8dc", "#ffffff", "#e4dcc0", "#cfc4a4"], moonAt: [0.5, 0.36, 15], star: ["#7880c8", "#c8ccf8", "#ffffff"],
    far: ["#3c4484", "#2e346c", "#50589c", "#7078b4"], near: ["#28326a", "#1e2654", "#364480", "#4c5c98"], ground: ["#16264a", "#1e3658", "#2a4a68", "#3c6478", "#58868c", "#88b4a8"], leaf: ["#122044", "#1a3054", "#244668", "#34607c", "#508690", "#88bcb0"], stone: ["#2e3464", "#454c80", "#646ca0", "#8c94c0", "#bcc4e0", "#f4f4ff"],
    water: ["#3850a0", "#4c6cbc", "#7c9cdc", "#dce8ff"], path: ["#4c5488", "#6870a4", "#8c94c0", "#b4bcdc"], roof: ["#33386e", "#4c5490", "#6c78b2", "#94a4d2", "#c4d2ec", "#ffffff"], peaks: [[24, 12, 40, 80], [110, 6, 30, 70], [196, 12, 38, 84], [272, 16, 42, 70]], soft: true, tree: "fir" },
};

export const SKY = 92, STEP = 48, WIDE = 288, SWING = [0, 34, 50, 34, 0, -34, -50, -34];
/** Where the stops of a world stand, in art pixels from the top left corner. */
export const stops = (n) => Array.from({ length: n }, (_, i) => [WIDE / 2 + SWING[(i + 1) % 8], SKY + 44 + i * STEP]);

/** One world from its sky down to the viewer's feet, with a path through `n` stops. */
export function world(id, n, seed) {
  const P = WORLDS[id], H = SKY + 44 + n * STEP + 22, y0 = SKY - 4, dz = 0.8, depth = Math.ceil((H - y0) / dz) + 14, r = rng(seed), out = canvas(WIDE, H);
  const rough = fbm(seed, 3), fine = noise(seed + 3), wob = noise(seed + 7), crest = ridged(seed + 1, 3), at = stops(n), zOf = (y) => (y - y0) / dz;
  // the path: a smooth line through the stops, coming from the hills and leaving at the bottom
  const pts = [[WIDE / 2 + 20, SKY + 4], ...at, [at.at(-1)[0] + (n % 2 ? 14 : -14), H + 30]], line = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]; for (let k = 0; k < 40; k++) { const t = k / 40, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); line.push([q(0), zOf(q(1))]); } }
  const near = new Map(); for (const [x, z] of line) { const k = Math.floor(z / 12); for (const j of [k - 2, k - 1, k, k + 1, k + 2]) near.set(j, [...(near.get(j) ?? []), [x, z]]); }
  const toPath = (x, z) => { let d = 99; for (const [px, pz] of near.get(Math.floor(z / 12)) ?? []) d = Math.min(d, Math.hypot(x - px, (z - pz) * dz)); return d; };
  const rivers = n > 4 ? [zOf(at[2][1] + STEP / 2), zOf(at[n > 6 ? 6 : 4][1] + STEP / 2)] : [], bed = (x, z) => rivers.reduce((d, zr) => Math.min(d, Math.abs(z - zr - wob(x / 38, zr) * 15 - Math.sin(x / 31 + zr) * 5)), 99);
  const height = (x, z) => {
    let m = 0;
    for (const [px, pz, ph, pr] of P.peaks) { const dx = x - px, d0 = (z - pz) * 1.2, a = Math.atan2(d0, dx), d = Math.hypot(dx, d0), u = Math.max(0, 1 - d / (pr * (1 + (P.soft ? 0 : 0.3 * wob(a * 2.4 + px, d * 0.02) + 0.14 * wob(a * 6 + px * 3, d * 0.05))))); m = Math.max(m, ph * (P.soft ? u * u * (3 - 2 * u) : u)); }
    if (!P.soft) m *= 1 + 0.3 * (crest(x / 22, z / 20) - 0.45);
    const land = 3 + 7 * (0.5 + 0.5 * rough(x / 52, z / 44)), sink = smooth(4, 13, bed(x, z));
    return Math.max(m * (1 - smooth(34, 62, z)), land * smooth(24, 60, z) * sink + (z > 60 ? 0 : 0));
  };
  const paint = (cells, ...ramps) => dress(cells, ramps), things = [], free = (x, z, gap) => toPath(x, z) > gap && bed(x, z) > 14 && at.every(([ax, ay]) => Math.hypot(x - ax, (z - zOf(ay)) * dz) > gap + 12);
  const L = P.leaf, dull = L.map((c) => mix(c, P.near[1], 0.4));
  const tree = (h, s, ramp) => (P.tree === "shard" ? paint(A.shard(h, s), ramp) : P.tree === "fir" ? paint(A.fir(h, s), ramp, WOOD) : paint(A.leafy(h, s), ramp, WOOD));
  // landmarks first, then trees around them
  const place = (z0, side, art, shadow) => { for (let k = 0; k < 90; k++) { const x = WIDE / 2 + side * (24 + k * 0.8), z = zOf(z0) + (k % 3) * 6; if (free(x, z, 15 + art[0].length * 0.42) && x > 30 && x < WIDE - 30) { things.push({ x, z, art, shadow, mark: true, sink: 1 }); return; } } };
  const roofs = [P.stone.map((c, i) => mix(c, "#fbecd0", i > 2 ? 0.5 : 0.15)), P.roof, LAMP, WOOD, P.stone];
  for (let i = 0; i < n; i++) { const [ax, ay] = at[i], side = ax >= WIDE / 2 ? -1 : 1; if (i % 3 === 0) place(ay, side, id === "meadow" && i === 3 ? paint(A.windmill(0.9), ...roofs) : id === "forest" ? paint(A.mushroom(13, i), ["#7a1f5c", "#b02e74", "#dc4c86", "#f8809c", "#ffb4b4", "#fff0e0"], ["#8c84b8", "#aaa4d0", "#cbc6e6", "#e6e2f6", "#ffffff", "#ffffff"], LAMP) : id === "stones" ? paint(A.rock(11, i), P.stone) : P.tree === "shard" ? paint(A.shard(30, i), L) : id === "snow" && i ? paint(A.shard(20, i), ["#3a6ab8", "#5a94d8", "#86c0f0", "#b8e4fc", "#e6f8ff", "#ffffff"]) : paint(A.cottage(0.9, i % 2 ? 0.5 : -0.5), ...roofs), 9); else if (i % 3 === 1) place(ay - 6, side, paint(A.post(), WOOD, LAMP), 4); }
  for (let z = 40; z < depth - 4; z += 6.4) for (let x = 4; x < WIDE - 4; x += 8.4) {
    const X = x + r() * 7, Z = z + r() * 5, edge = Math.abs(X - WIDE / 2) / (WIDE / 2), dense = rough(X / 34 + 9, Z / 30);
    if (!free(X, Z, 10) || things.some((t) => t.mark && Math.hypot(t.x - X, (t.z - Z) * dz - 4) < 15 + (t.art[0].length >> 1) * 0.6)) continue;
    const pick = r();
    if (dense + edge * 0.75 + (Z < 70 ? 0.3 : 0) > 0.42) { const h = Z < 66 ? [9, 12][Math.floor(r() * 2)] : [14, 18, 22, 26][Math.floor(r() * 4)]; things.push({ x: X, z: Z, art: tree(h, h + Math.floor(r() * 3), Z < 66 ? dull : pick < 0.18 && id === "autumn" ? ["#7a4a20", "#a06a24", "#c8902e", "#e8b83e", "#fbdc64", "#fff0a0"] : L), shadow: Math.round(h * 0.4) }); }
    else if (pick < 0.035) things.push({ x: X, z: Z, art: paint(A.rock(3 + Math.floor(r() * 3), 3 + Math.floor(r() * 3)), P.stone), shadow: 5 });
    else if (pick < 0.08) things.push({ x: X, z: Z, art: paint(A.bush(3 + Math.floor(r() * 3), 3 + Math.floor(r() * 3)), L), shadow: 6 });
    else if (P.glow && pick < 0.12) things.push({ x: X, z: Z, art: paint(A.mushroom(6, 2), ["#1c92ae", "#2cb4c8", "#5cdcdc", "#a0f8ee", "#e0fffa", "#ffffff"], ["#8c84b8", "#aaa4d0", "#cbc6e6", "#e6e2f6", "#ffffff", "#ffffff"], LAMP), shadow: 3 });
  }
  terrain(out, { depth, y0, dz, kh: 0.92, height, seed, things, light: [-0.6, 0.66, 0.4], ground: (x, z, h, l, up) => {
    const d = z > 44 ? toPath(x, z) : 99, w = 5.8 * smooth(38, 76, z) + 1 + fine(x / 7, z / 7) * 0.9, wet = bed(x, z) - fine(x / 9, z / 9) * 1.4;
    if (wet < 8.4 && z > 40) {
      if (d < w - 0.4) return Math.round(z * 0.8) % 3 ? WOOD[3 + (Math.floor(x / 9 + z) % 2)] : WOOD[1];
      return wet > 7 ? P.water[3] : wet > 5.6 ? P.water[2] : fine(x / 9, z * 0.7) > 0.42 ? P.water[2] : fine(x / 6 + 40, z * 0.5) > 0 ? P.water[1] : P.water[0];
    }
    if (d < w) return d > w - 1.3 ? P.path[0] : step(P.path.slice(1), l + fine(x * 0.5, z * 0.6) * 0.14, [0.5, 0.74]);
    if (h > (P.white ? 14 : 30) && z < 48 && !P.soft) return step([P.far[1], P.far[0], P.far[2], P.far[3], P.white ? "#ffffff" : mix(P.far[3], "#ffffff", 0.35)], l, [0.16, 0.36, 0.56, 0.76]);
    if (z < 40) return step([P.near[1], P.near[0], P.near[2], P.near[3]], l + rough(x / 12, z / 9) * 0.12, [0.3, 0.52, 0.76]);
    const g = l * 0.8 + 0.1 + rough(x / 24, z / 18) * 0.22 + fine(x * 0.3, z * 0.5) * 0.06;
    return step(P.ground.slice(1), g, [0.36, 0.5, 0.64, 0.86]);
  } });
  for (let i = 0; i < n * 26; i++) { const x = Math.floor(r() * WIDE), y = SKY + 30 + Math.floor(r() * (H - SKY - 32)), c = (id === "forest" || id === "crystal" ? ["#8cf0ee", "#c4b2fa", "#5cdcdc"] : id === "snow" ? ["#ffffff", "#ffffff", "#a4ccd4"] : ["#ffd25a", "#ff9fb0", "#fff6da"])[i % 3]; if (P.ground.slice(1, 5).includes(out[y]?.[x])) out[y][x] = c; }
  tidy(out, 1, (c) => ["#ffd25a", "#ff9fb0", "#fff6da", "#8cf0ee", "#c4b2fa", "#5cdcdc", "#ffffff"].includes(c));
  const back = sky(P, WIDE, H, SKY + 6, { moonAt: [WIDE / 2 - 97 + P.moonAt[0] * 195, P.moonAt[1] * SKY + 8], seed: seed + 2 });
  return { art: out.map((q, y) => q.map((c, x) => c ?? back[y][x])), stops: at };
}
/** The upper part of a world as a stage: a rival's home, 288 × 170. */
export const stage = (id, seed) => crop(world(id, 2, seed).art, 0, 0, WIDE, 170);
