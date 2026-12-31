import { clamp, noise } from "./lib.mjs";

/**
 * Paints a height field seen from the front and slightly above, back to front, so that near hills hide far ones.
 * `height(x, z)` in art pixels, z grows towards the viewer. `ground(x, z, h, light, slope)` returns a colour, or null to
 * leave what is behind. `things` are sprites { x, z, art, sink } that stand on the ground and are hidden by nearer hills.
 */
export function terrain(out, { depth, y0, dz = 0.35, kh = 0.94, height, ground, things = [], light = [-0.62, 0.62, 0.48], seed = 1 }) {
  const W = out[0].length, H = out.length, ll = Math.hypot(...light), L = light.map((v) => v / ll), grain = noise(seed);
  const row = (z) => Array.from({ length: W + 2 }, (_, i) => height(i - 1, z));
  const y = (h, z) => Math.round(y0 + z * dz - h * kh);
  const shade = Array.from({ length: depth + 1 }, () => null);
  const byRow = new Map();
  for (const t of things) { const z = clamp(Math.round(t.z), 0, depth); byRow.set(z, [...(byRow.get(z) ?? []), t]); }
  // a soft shadow on the ground, down and to the right of each thing
  for (const t of things) if (t.shadow) for (let j = -1; j <= 2; j++) for (let i = 0; i < t.shadow; i++) { const z = Math.round(t.z) + j, x = Math.round(t.x) + i - 1; if (shade[z] === undefined || Math.abs(j - 0.5) > 1.6 - i / t.shadow) continue; (shade[z] ??= new Set()).add(x); }
  let back = row(-1), here = row(0);
  for (let z = 0; z <= depth; z++) {
    const front = row(z + 1);
    for (let x = 0; x < W; x++) {
      const h = here[x + 1], nx = here[x] - here[x + 2], nz = back[x + 1] - front[x + 1], nl = Math.hypot(nx, 2, nz);
      let l = clamp((nx * L[0] + 2 * L[1] + nz * L[2]) / nl, 0, 1) + grain(x * 0.45, z * 0.8) * 0.05;
      if (shade[z]?.has(x)) l -= 0.3;
      const c = ground(x, z, h, l, 2 / nl);
      if (!c) continue;
      const top = y(h, z), end = Math.max(top + 1, y(front[x + 1], z + 1));
      for (let j = Math.max(0, top); j < Math.min(H, end + 1); j++) out[j][x] = c;
    }
    for (const t of byRow.get(z) ?? []) {
      const w = t.art[0].length, X = Math.round(t.x - w / 2), Y = y(height(t.x, z), z) - t.art.length + (t.sink ?? 1);
      t.art.forEach((r, j) => r.forEach((c, i) => { if (c && out[Y + j] && X + i >= 0 && X + i < W) out[Y + j][X + i] = c; }));
    }
    back = here; here = front;
  }
  return { at: (x, z) => [Math.round(x), y(height(x, z), z)] };
}
