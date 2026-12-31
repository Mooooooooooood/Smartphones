import { deflateSync } from "node:zlib";
import { render } from "./sdf.mjs";
import { writeFileSync } from "node:fs";

// Pictures are rows of "#rrggbb" strings; null is see-through.
export const canvas = (w, h, fill = null) => Array.from({ length: h }, () => Array(w).fill(fill));
export const stamp = (to, from, x, y) => from.forEach((r, j) => r.forEach((c, i) => { if (c && to[y + j] && x + i >= 0 && x + i < to[0].length) to[y + j][x + i] = c; }));
export const flip = (g) => g.map((r) => [...r].reverse());
export const crop = (g, x, y, w, h) => g.slice(y, y + h).map((r) => r.slice(x, x + w));

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const parts = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixed = new Map();
export const mix = (a, b, t) => { const k = a + b + t; if (!mixed.has(k)) { const p = parts(a), q = parts(b); mixed.set(k, "#" + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, "0")).join("")); } return mixed.get(k); };

/** Same seed, same numbers, on every machine. */
export const rng = (s) => () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647 / 7 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise over the plane, -1 to 1. */
export const noise = (seed) => (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, seed), hash(i + 1, j, seed), u), lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u), v) * 2 - 1; };
export const fbm = (seed, octaves = 4) => { const n = Array.from({ length: octaves }, (_, i) => noise(seed + i * 17)); return (x, y = 0) => { let a = 1, sum = 0, top = 0; for (const f of n) { sum += f(x, y) * a; top += a; a *= 0.5; x *= 2; y *= 2; } return sum / top; }; };
/** Noise with sharp crests, 0 to 1: mountains. */
export const ridged = (seed, octaves = 4) => { const n = Array.from({ length: octaves }, (_, i) => noise(seed + i * 31)); return (x, y = 0) => { let a = 1, sum = 0, top = 0, w = 1; for (const f of n) { const r = (1 - Math.abs(f(x, y))) ** 2 * w; sum += r * a; top += a; w = clamp(r * 1.6, 0, 1); a *= 0.5; x *= 2.03; y *= 2.03; } return sum / top; }; };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The tone of a ramp for v = 0..1, with a narrow band of ordered dither between two tones. */
export const tone = (ramp, v, x, y, soft = 2.2) => { const t = clamp(v, 0, 0.9999) * (ramp.length - 1), i = Math.floor(t), f = clamp((t - i - 0.5) * soft + 0.5, 0, 1); return ramp[i + (f * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5 ? 1 : 0)]; };

const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(t)); return Buffer.concat([l, t, c]); };
/** Writes a picture as an indexed PNG, each pixel drawn `scale` times as large. Returns the file's bytes. */
export function writePng(file, rows, scale = 1) {
  const colours = [...new Set(rows.flat())].filter(Boolean), W = rows[0].length;
  if (colours.length > 255) throw new Error(`${file}: ${colours.length} colours, a sheet holds 255`);
  const solid = rows.every((r) => r.every(Boolean)); // the App Store refuses an icon that could be see-through
  const at = new Map(colours.map((c, i) => [c, i + 1])), w = W * scale, h = rows.length * scale, raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = at.get(rows[Math.floor(y / scale)][Math.floor(x / scale)]) ?? 0;
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3;
  const bytes = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("PLTE", Buffer.from([0, 0, 0, ...colours.flatMap(parts)])), ...(solid ? [] : [chunk("tRNS", Buffer.from([0]))]), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
  writeFileSync(file, bytes);
  return bytes;
}
/** Writes a favicon: one plain 32-bit bitmap for each scale, because Next's bundler refuses pictures with a palette in there. */
export function writeIco(file, rows, scales) {
  const maps = scales.map((s) => {
    const n = rows.length * s, b = Buffer.alloc(40 + n * n * 4 + ((n + 31) >> 5) * 4 * n);
    b.writeUInt32LE(40, 0); b.writeInt32LE(n, 4); b.writeInt32LE(n * 2, 8); b.writeUInt16LE(1, 12); b.writeUInt16LE(32, 14);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = rows[Math.floor(y / s)][Math.floor(x / s)]; if (c) b.writeUInt32LE((0xff000000 | parseInt(c.slice(1), 16)) >>> 0, 40 + ((n - 1 - y) * n + x) * 4); }
    return b;
  });
  const head = Buffer.alloc(6 + 16 * maps.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(maps.length, 4);
  let from = head.length;
  maps.forEach((b, i) => { const e = 6 + i * 16, n = rows.length * scales[i]; head[e] = head[e + 1] = n; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(b.length, e + 8); head.writeUInt32LE(from, e + 12); from += b.length; });
  writeFileSync(file, Buffer.concat([head, ...maps]));
}
/** Lone pixels take the colour that most of their neighbours have: clusters read as shapes, specks as noise. */
export const tidy = (g, passes = 1, keep = () => false) => { for (let p = 0; p < passes; p++) { const old = g.map((r) => [...r]); for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { const c = old[y][x]; if (!c || keep(c)) continue; const near = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([i, j]) => old[j]?.[i]).filter(Boolean); if (near.length < 3 || near.includes(c)) continue; const n = new Map(); for (const q of near) n.set(q, (n.get(q) ?? 0) + 1); g[y][x] = [...n].sort((a, b) => b[1] - a[1])[0][0]; } } return g; };

/** Renders 3D parts to cells { m: material, t: tone 0..5 (6 = glint) }, to be coloured later. */
export const bake = (parts, options, cuts = [0.18, 0.33, 0.48, 0.64, 0.82]) => render(parts, options).map((r) => r.map((c) => { if (!c) return null; let t = 0; while (t < cuts.length && c.l > cuts[t]) t++; return { m: c.m, t: options.glint && c.s > options.glint ? 6 : t }; }));
/** Colours baked cells with one ramp per material; `line` draws an outline around the figure. */
export const dress = (cells, ramps, line = null) => cells.map((r, y) => r.map((c, x) => { if (c) { const ramp = ramps[c.m]; return ramp[Math.min(c.t, ramp.length - 1)]; } return line && [[x - 1, y], [x + 1, y], [x, y + 1], [x, y - 1]].some(([i, j]) => cells[j]?.[i]) ? line : null; }));
/** Cuts the empty margin off a picture. */
export const trim = (g) => { const ys = g.map((r, i) => (r.some(Boolean) ? i : -1)).filter((i) => i >= 0), xs = g[0].map((_, i) => (g.some((r) => r[i]) ? i : -1)).filter((i) => i >= 0); return crop(g, xs[0], ys[0], xs.at(-1) - xs[0] + 1, ys.at(-1) - ys[0] + 1); };
