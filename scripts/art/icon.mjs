import { at, castSheet, CHARACTERS, crown, face, HERO, MOODS } from "./cast.mjs";
import { bake, canvas, clamp, crop, dress, flip, noise, stamp, tone } from "./lib.mjs";
import { INK, RAMPS, TIMES } from "./palettes.mjs";
import { cloud, home } from "./scenes.mjs";

// The game's sign: a pawn that wears the crown already, before the evening sun.
const PAWN = [...HERO.p, ...at(crown(37.6, 9.4, 7, 4.6).map((p) => ({ ...p, material: p.material === 1 ? 3 : 4 })), -0.15, 0, 34)];
const pawn = (view) => dress(bake(PAWN, { tilt: 14, ss: 4, light: [-0.55, 0.68, 0.7], glint: 0.5, ...view }, [0.2, 0.36, 0.5, 0.66, 0.84]), ["ivory", "gold", "coral", "gold", "cyan"].map((r) => RAMPS[r]), INK.soft);
/** As large as everybody else in the game. */
export const small = (mood = "happy") => face(pawn({ w: 48, h: 60, foot: 5.4 }), "p", mood, "ivory");
const FACE = `
....xxxx............xxxx....
...xxxxxx..........xxxxxx...
...xwwxxx..........xwwxxx...
...xwwwxx..........xwwwxx...
...xxwxxx..........xxwxxx...
...xxxxxx..........xxxxxx...
...xxxxxx..........xxxxxx...
....xxxx............xxxx....
............................
kkkk.......mmmmmm.......kkkk
.kkkk......mttttm......kkkk.
............mttm............
.............mm.............`.trim().split("\n");
const SKIN = { x: "#1a1030", w: "#ffffff", k: "#ff9f8f", m: "#8f2142", t: "#ff7f8f" };
/** Close up, 64 dots wide. */
function large() {
  const g = pawn({ w: 64, h: 64, foot: -11, scale: 1.36 });
  FACE.forEach((r, j) => [...r].forEach((c, i) => { if (SKIN[c]) g[30 + j][18 + i] = SKIN[c]; }));
  return g;
}
/** The app icon, 64 by 64 dots. `safe` keeps everything inside the circle that some launchers cut out. */
export function icon({ safe = false } = {}) {
  const n = 64, P = TIMES.dusk, g = canvas(n, n), w = noise(4), R = 25;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32);
    g[y][x] = d < R ? tone(["#ff9a76", "#ffb887", "#ffd59a", "#ffeab4", "#fff6d8"], clamp(1 - (y - 32 + R) / (2.1 * R), 0, 1), x, y) : tone(P.sky.slice(2, 9), (y / n) ** 1.1 * 0.8 + 0.34 * Math.exp(-(d - R) / 9), x, y);
  }
  for (const [base, amp, f, ramp] of [[50, 5, 0.08, [P.near[1], P.near[0], P.near[2]]], [58, 3, 0.1, P.ground.slice(1, 4)]]) for (let x = 0; x < n; x++) {
    const top = Math.round(base + w(x * f, base) * amp - Math.abs(x - n / 2) * 0.12);
    for (let y = top; y < n; y++) g[y][x] = ramp[y - top < 1 ? 2 : y - top < 4 ? 1 : 0];
  }
  if (safe) stamp(g, small(), 8, 1); else stamp(g, large(), 0, 0);
  return g;
}

/** The same head in sixteen dots, for browser tabs. */
const TAB = `
...oo..oo..oo...
..ogGooggoogGo..
..oggoggGGoGGo..
..oggggccGGGGo..
..oDDDDDDDDDDo..
.oiiiiiiIIIIIJo.
.oiieeiiIIeeIJo.
.oiieeiiIIeeIJo.
.oiiiiiiIIIIJJo.
..oiiiiIIIIJJo..
...osssssSSSo...
....oiiIIIJo....
...oiiiIIIJJo...
..oiiiiIIIIJJo..
..oiiiiIIIIJJo..
..oooooooooooo..`.trim().split("\n");
const TINT = { o: INK.soft, g: "#fff0a8", G: "#ffd25a", D: "#c0711f", c: "#43c8d8", i: "#fff7de", I: "#f5dfb6", J: "#bd8873", e: "#1a1030", s: "#f0605a", S: "#c93a4e" };
export const tab = () => TAB.map((r) => [...r].map((c) => TINT[c] ?? null));

/** The name in the letters of Jersey 20, golden with a dark edge. */
const NAME = `
#####....................................................................
######................................................................#..
##..###..............................................................##..
##...##..#####..##..##..##.######...######..##..##..######..######..#####
##...##.###.###.##..##..##.###.###.###..##..##..##..###.###.##..##..#####
#######......##.##..##..##.##...##.###..##..##..##..##...##.##.......##..
######....#####.##..##..##.##...##.###..##..##..##..#######.######...##..
##.......##..##.##..##..##.##...##.###..##..##..##..##..........##...##..
##......###..##..########..##...##.###..##..##..##..###.###.##..##...###.
##.......######...##..##...##...##..######..######..######..######...####
........................................##...............................
........................................##...............................
........................................##...............................`.trim().split("\n");
function wordmark(dot = 3) {
  const w = NAME[0].length * dot, h = NAME.length * dot, g = canvas(w + 4, h + 6), G = RAMPS.gold, near = [-2, -1, 0, 1, 2];
  const on = (x, y) => NAME[Math.floor(y / dot)]?.[Math.floor(x / dot)] === "#";
  for (let y = -2; y < h + 4; y++) for (let x = -2; x < w + 2; x++) {
    if (on(x, y)) g[y + 2][x + 2] = !on(x, y - 1) ? G[6] : !on(x, y + 1) ? G[2] : y < dot * 4 ? G[5] : y < dot * 7 ? G[4] : G[3];
    else if (near.some((i) => near.some((j) => Math.abs(i) + Math.abs(j) < 4 && on(x + i, y + j)))) g[y + 2][x + 2] = INK.soft;
    else if (on(x, y - 3) || on(x, y - 4)) g[y + 2][x + 2] = "#1b1244";
  }
  return g;
}
/** What a shared link shows, 400 by 210 dots: the evening on Home and everybody the player meets, the crowned pawn in the middle. */
export function card() {
  const P = TIMES.dusk, h = home(P, 244), g = h.sky, cast = castSheet(), y = 84;
  stamp(g, cloud(P, 58, 3, 4), 318, 104); stamp(g, h.back, 0, 0); stamp(g, h.water.frames[0], ...h.water.at); stamp(g, h.flags.frames[0], ...h.flags.at); stamp(g, h.shore, 0, 0);
  const who = (k, mood) => crop(cast, MOODS.indexOf(mood) * 48, CHARACTERS.indexOf(k) * 60, 48, 60);
  for (const [k, mood, x, dy, mirror] of [["onyx", "smug", 352, 0], ["sable", "idle", 318, 3], ["vex", "smug", 283, 0], ["cassius", "happy", 0, 0], ["vera", "idle", 34, 3], ["bramble", "happy", 70, 0], ["bea", "happy", 106, 4], ["gallop", "happy", 246, 4], ["pip", "happy", 210, 5]]) stamp(g, mirror ? flip(who(k, mood)) : who(k, mood), x, y + 138 + dy);
  stamp(g, small(), 158, y + 146);
  stamp(g, wordmark(), 14, y + 6);
  return crop(g, 0, y, 400, 210);
}
