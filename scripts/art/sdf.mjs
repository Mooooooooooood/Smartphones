// Small signed-distance toolkit: shapes in "art pixels", y up, z towards the viewer.
export const V = (x, y, z) => [x, y, z];
export const len = (x, y, z = 0) => Math.hypot(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

/** Distance to a closed polygon in (r, y), negative inside. */
function polygon(points, px, py) {
  let d = Infinity, s = 1;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j];
    const ex = bx - ax, ey = by - ay, wx = px - ax, wy = py - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    const c1 = py >= ay, c2 = py < by, c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
/** Turned on a lathe: outline as [radius, height] from bottom to top. */
export const lathe = (outline, round = 0.35, cx = 0, cz = 0) => {
  const pts = [[0, outline[0][1]], ...outline, [0, outline[outline.length - 1][1]]];
  // mirror to the other side so that the axis itself is not an edge
  const all = [...outline.map(([r, y]) => [r, y]), ...[...outline].reverse().map(([r, y]) => [-r, y])];
  return (x, y, z) => polygon(all, Math.hypot(x - cx, z - cz), y) - round;
};
export const sphere = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
export const ellipsoid = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const px = x - cx, py = y - cy, pz = z - cz;
  const k0 = len(px / rx, py / ry, pz / rz), k1 = len(px / rx ** 2, py / ry ** 2, pz / rz ** 2);
  return k0 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** Round stick from a to b, thickness from ra to rb. */
export const stick = (a, b, ra, rb = ra) => {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2;
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const h = clamp((p[0] * ba[0] + p[1] * ba[1] + p[2] * ba[2]) / l2, 0, 1);
    return len(p[0] - ba[0] * h, p[1] - ba[1] * h, p[2] - ba[2] * h) - mix(ra, rb, h);
  };
};
export const box = (cx, cy, cz, hx, hy, hz, round = 0.15, rotY = 0, rotZ = 0) => {
  const c = Math.cos(rotY), s = Math.sin(rotY), cz2 = Math.cos(rotZ), sz2 = Math.sin(rotZ);
  return (x, y, z) => {
    let px = x - cx, py = y - cy, pz = z - cz;
    [px, pz] = [c * px + s * pz, -s * px + c * pz];
    [px, py] = [cz2 * px + sz2 * py, -sz2 * px + cz2 * py];
    const qx = Math.abs(px) - hx + round, qy = Math.abs(py) - hy + round, qz = Math.abs(pz) - hz + round;
    return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
  };
};
export const union = (...f) => (x, y, z) => { let d = Infinity; for (const g of f) d = Math.min(d, g(x, y, z)); return d; };
export const blend = (k, ...f) => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) {
    const e = f[i](x, y, z), h = clamp(0.5 + (0.5 * (e - d)) / k, 0, 1);
    d = mix(e, d, h) - k * h * (1 - h);
  }
  return d;
};
export const cut = (a, ...b) => (x, y, z) => { let d = a(x, y, z); for (const g of b) d = Math.max(d, -g(x, y, z)); return d; };

/**
 * Renders parts [{ shape, material }] to a grid of { m: material or -1, l: light 0..1 }.
 * The camera looks down by `tilt` degrees; light comes from the upper left and the front.
 */
export function render(parts, { w, h, cx = w / 2, foot = 2, tilt = 20, ss = 4, turn = 0, light = [-0.55, 0.72, 0.62], squash = 1, scale = 1 }) {
  const a = (tilt * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(turn), st = Math.sin(turn);
  const ll = len(...light), L = light.map((v) => v / ll);
  const map = (x, y, z) => {
    // the object turns around its axis; the light stays
    const rx = (ct * x + st * z) / scale, rz = (-st * x + ct * z) / scale, ry = y / squash / scale;
    let d = Infinity, m = -1;
    for (const p of parts) { const e = p.shape(rx, ry, rz) * scale; if (e < d) { d = e; m = p.material; } }
    return [d, m];
  };
  const grid = [];
  for (let py = 0; py < h; py++) {
    const row = [];
    for (let px = 0; px < w; px++) {
      let hits = 0, sum = 0, spec = 0, rim = 0; const votes = {};
      for (let i = 0; i < ss * ss; i++) {
        const sx = px + ((i % ss) + 0.5) / ss - cx, sy = h - foot - (py + (Math.floor(i / ss) + 0.5) / ss);
        // origin of the ray on the plane through the axis, moved back towards the camera
        let t = 0; const T = 60;
        const ox = sx, oy = sy * ca + T * sa, oz = -sy * sa + T * ca;
        // sy measures the height on screen of the point (0, sy / ca, 0)
        let hit = null;
        for (let k = 0; k < 90 && t < 120; k++) {
          const x = ox, y = oy - sa * t, z = oz - ca * t;
          const [d, m] = map(x, y, z);
          if (d < 0.02) { hit = [x, y, z, m]; break; }
          t += Math.max(0.02, d * 0.9);
        }
        if (!hit) continue;
        const [x, y, z, m] = hit, e = 0.06;
        let nx = map(x + e, y, z)[0] - map(x - e, y, z)[0], ny = map(x, y + e, z)[0] - map(x, y - e, z)[0], nz = map(x, y, z + e)[0] - map(x, y, z - e)[0];
        const nl = len(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        // corners darken where the shape folds in on itself
        let ao = 1; for (const s of [0.8, 1.8]) ao -= Math.max(0, s - map(x + nx * s, y + ny * s, z + nz * s)[0]) * (0.28 / s);
        // shadow the piece casts on itself
        let sh = 1; for (let s = 0.7; s < 9; s += 0.7) { if (map(x + L[0] * s, y + L[1] * s, z + L[2] * s)[0] < 0.05) { sh = 0.55; break; } }
        const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        const v = [0, sa, ca], hx = L[0] + v[0], hy = L[1] + v[1], hz = L[2] + v[2], hl = len(hx, hy, hz);
        const sp = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl) ** 26;
        const fres = (1 - Math.max(0, nx * v[0] + ny * v[1] + nz * v[2]));
        hits++; votes[m] = (votes[m] ?? 0) + 1;
        sum += (0.2 + 0.14 * ny + 0.72 * dif * sh) * Math.max(0.35, ao);
        spec += sp * sh; rim += nx > 0.25 && ny > -0.3 ? fres * fres : 0;
      }
      if (hits < (ss * ss) / 2) row.push(null);
      else row.push({ m: Number(Object.entries(votes).sort((p, q) => q[1] - p[1])[0][0]), l: sum / hits, s: spec / hits, r: rim / hits });
    }
    grid.push(row);
  }
  return grid;
}
