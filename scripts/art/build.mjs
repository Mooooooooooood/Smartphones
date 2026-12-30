// Paints every picture of the game into src/art, the icons and the share picture into public, the iPhone's icon and launch picture into ios. Run with `npm run art`; `npm run test:art` checks that the files match.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { canvas, crop, stamp, tone, writeIco, writePng } from "./lib.mjs";
import { RAMPS } from "./palettes.mjs";

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, "../.."), OUT = join(ROOT, "src/art");
const ICONS = ["public/icon-192.png", "public/icon-512.png", "public/maskable-icon-512.png", "public/apple-touch-icon.png", "public/og-image.png", "src/app/favicon.ico", ...["AppIcon.appiconset/AppIcon-512@2x", "Splash.imageset/splash", "Splash.imageset/splash@2x", "Splash.imageset/splash@3x"].map((f) => `ios/App/App/Assets.xcassets/${f}.png`)];
const sha = (b) => createHash("sha256").update(b).digest("hex").slice(0, 16);
export const sources = () => sha(readdirSync(here).filter((f) => f.endsWith(".mjs")).sort().map((f) => readFileSync(join(here, f), "utf8")).join("\n"));
export const onFile = () => Object.fromEntries([...readdirSync(OUT).filter((f) => f !== "painted.json").sort().map((f) => [f, join(OUT, f)]), ...ICONS.map((f) => [f, join(ROOT, f)])].map(([f, path]) => [f, sha(readFileSync(path))]));
const light = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** WCAG contrast of two colours. */
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** One class per picture, `a-<file>`, sized in art pixels. The Home scene takes the picture of the hour, so that no other one is loaded. */
function stylesheet(edges) {
  const lines = readdirSync(OUT).filter((f) => f.endsWith(".png")).sort().map((f) => {
    const id = f.slice(0, -4), h = id.match(/^home-(\w+)-(\w+)$/), b = readFileSync(join(OUT, f));
    return `${h ? `html[data-time=${h[1]}] .home-${h[2]}` : `.a-${id}`}{background-image:url(./${f});background-size:calc(${b.readUInt32BE(16)}*var(--px)) calc(${b.readUInt32BE(20)}*var(--px))}`;
  });
  // Above and below the picture of Home, on screens taller than it.
  for (const [hour, [sky, ground]] of Object.entries(edges)) lines.push(`html[data-time=${hour}] .home{--sky:${sky};--ground:${ground}}`);
  return `/* Written by scripts/art/build.mjs. */\n${lines.join("\n")}\n`;
}
const commonest = (row) => Object.entries(row.reduce((n, c) => ({ ...n, [c]: (n[c] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0][0];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [{ castSheet, CHARACTERS, COLOURS, FORMS, heroSheets, MOODS }, { BOARDS, boardSheet, crest, RANKS, SETS, setSheet }, { gate, OBJECTS, picture, stone }, { glyphs }, { cloud, home, TIMES }, W, { BADGES, MARKS }, { homes }, { NAMES, sheets }] = await Promise.all(["cast", "pieces", "objects", "glyphs", "scenes", "worlds", "marks", "homes", "prizes"].map((f) => import(`./${f}.mjs`)));
  const only = process.argv[2];
  mkdirSync(OUT, { recursive: true });
  if (!only) for (const f of readdirSync(OUT)) if (f.endsWith(".png")) rmSync(join(OUT, f));
  let total = 0; const save = (name, art) => { const n = writePng(join(OUT, `${name}.png`), art).length; total += n; console.log(`${name}.png ${art[0].length}×${art.length} ${(n / 1024).toFixed(1)} KB`); };
  const row = (items) => { const h = Math.max(...items.map((g) => g.length)), g = canvas(items.reduce((a, i) => a + i[0].length, 0), h); let x = 0; for (const i of items) { stamp(g, i, x, h - i.length); x += i[0].length; } return g; };
  const stack = (items) => { const g = canvas(items[0][0].length, items.reduce((a, i) => a + i.length, 0)); let y = 0; for (const i of items) { stamp(g, i, 0, y); y += i.length; } return g; };
  const meta = { moods: MOODS, cast: CHARACTERS, forms: FORMS, colours: Object.keys(COLOURS), objects: Object.keys(OBJECTS), marks: Object.keys(MARKS), badges: Object.keys(BADGES), glyphs: glyphs(), ...NAMES,
    // The splinters of a taken piece; for a board's light and dark squares the plain ground under a digit and the ink that reads best on it.
    sets: Object.fromEntries(Object.entries(SETS).map(([id, s]) => [id, Object.fromEntries(Object.entries(s).map(([side, [body, trim]]) => [side, [RAMPS[body][5], RAMPS[body][3], RAMPS[trim][4]]]))])),
    boards: Object.fromEntries(Object.entries(BOARDS).map(([id, b]) => [id, [b.l[1], b.d[1]].map((c) => [c, ["#0a0720", "#ffffff"].sort((p, q) => contrast(q, c) - contrast(p, c))[0]])])), home: {}, worlds: {} };

  if (!only || only === "small") {
    save("cast", castSheet());
    for (const [id, g] of Object.entries(heroSheets())) save(`hero-${id}`, g);
    for (const id of Object.keys(SETS)) save(`pieces-${id}`, setSheet(id));
    for (const id of Object.keys(BOARDS)) save(`board-${id}`, boardSheet(id));
    for (const size of [12, 16, 24]) save(`objects-${size}`, row(Object.keys(OBJECTS).map((k) => picture(k, size))));
    save("marks", stack([row(Object.values(MARKS)), row([...Object.values(BADGES), canvas(24 * Object.keys(MARKS).length - 26, 13)])]));
    save("crests", row(RANKS.map((r) => crest(r))));
    save("stones", row([stone("silver"), stone("gold"), stone("jade")])); save("gates", row([gate("silver", "coal"), gate("ivory", "sun")]));
    // Where a page is longer than its landscape, the land dissolves into the colour of the page.
    save("nightfall", Array.from({ length: 40 }, (_, y) => Array.from({ length: 4 }, (_, x) => tone([null, "#120e2a"], (y + 1) / 41, x, y, 1))));
  }
  if (!only || only === "prizes") for (const [name, art] of Object.entries(sheets())) save(name, art);
  if (!only || only === "homes") for (const [name, size] of [["homes", 48], ["homes-big", 96]]) save(name, stack(homes(size).map(row)));
  if (!only || only === "home") {
    const skies = [], edges = {};
    for (const [id, P] of Object.entries(TIMES)) {
      const h = home(P); save(`home-${id}-sky`, h.sky); save(`home-${id}-back`, h.back); save(`home-${id}-water`, stack(h.water.frames)); save(`home-${id}-shore`, h.shore); edges[id] = [commonest(h.sky[0]), commonest(h.shore.at(-1))];
      skies.push(row([[58, 3], [34, 4], [40, 5], [22, 6]].map(([w, s]) => { const g = canvas(60, 24), c = cloud(P, w, s, 4); stamp(g, c, 0, 24 - c.length); return g; })));
      if (id === "dusk") save("flags", stack(h.flags.frames));
      meta.home = { size: h.size, water: [h.water.at[1], h.water.frames[0].length], flags: [...h.flags.at, h.flags.frames[0][0].length, h.flags.frames[0].length], hero: h.hero, lamp: h.lamp, edges };
    }
    save("clouds", stack(skies));
  }
  if (!only || only === "worlds") {
    ["meadow", "forest", "autumn", "snow"].forEach((id, i) => { const w = W.world(id, [9, 9, 8, 8][i], 11 + i * 7); save(`world-${id}`, w.art); meta.worlds[id] = { height: w.art.length, stops: w.stops }; });
    ["citadel", "crystal", "stones"].forEach((id, i) => { const art = W.stage(id, [61, 65, 70][i]); save(`stage-${id}`, art); meta.stage = art.length; });
  }
  if (!only || only === "icons") {
    const { card, icon, small, tab } = await import("./icon.mjs"), sign = icon(), hero = small();
    [[sign, 3], [sign, 8], [icon({ safe: true }), 8], [crop(sign, 2, 2, 60, 60), 3], [card(), 3]].forEach(([art, scale], i) => writePng(join(ROOT, ICONS[i]), art, scale));
    writeIco(join(ROOT, ICONS[5]), tab(), [1, 2, 3]);
    [[sign, 16], [hero, 3], [hero, 6], [hero, 9]].forEach(([art, scale], i) => writePng(join(ROOT, ICONS[6 + i]), art, scale));
  }
  const file = join(OUT, "atlas.json");
  if (only) { const old = JSON.parse(readFileSync(file, "utf8")); for (const k of ["home", "worlds"]) if (!Object.keys(meta[k]).length) meta[k] = old[k]; meta.stage ??= old.stage; }
  writeFileSync(file, JSON.stringify(meta, null, 1) + "\n");
  writeFileSync(join(OUT, "art.css"), stylesheet(meta.home.edges));
  writeFileSync(join(OUT, "painted.json"), JSON.stringify({ sources: sources(), files: onFile() }, null, 1) + "\n");
  console.log(`${(total / 1024).toFixed(0)} KB in all`);
}
