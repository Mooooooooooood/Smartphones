// Paints every picture of the game into src/art. Run with `npm run art`; `npm run test:art` checks that the files match.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { canvas, crop, stamp, trim, writePng } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url)), OUT = join(here, "../../src/art");
const sha = (b) => createHash("sha256").update(b).digest("hex").slice(0, 16);
export const sources = () => sha(readdirSync(here).filter((f) => f.endsWith(".mjs")).sort().map((f) => readFileSync(join(here, f), "utf8")).join("\n"));
export const onFile = () => Object.fromEntries(readdirSync(OUT).filter((f) => f.endsWith(".png")).sort().map((f) => [f, sha(readFileSync(join(OUT, f)))]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [{ castSheet, CHARACTERS, COLOURS, FORMS, heroSheets, MOODS }, { BOARDS, boardSheet, crest, RANKS, SETS, setSheet }, { capsule, draw, gate, MACHINE, OBJECTS, stone }, { glyphs }, { cloud, home, TIMES }, W] = await Promise.all(["cast", "pieces", "objects", "glyphs", "scenes", "worlds"].map((f) => import(`./${f}.mjs`)));
  const only = process.argv[2];
  mkdirSync(OUT, { recursive: true });
  if (!only) for (const f of readdirSync(OUT)) if (f.endsWith(".png")) rmSync(join(OUT, f));
  let total = 0; const save = (name, art) => { const n = writePng(join(OUT, `${name}.png`), art).length; total += n; console.log(`${name}.png ${art[0].length}×${art.length} ${(n / 1024).toFixed(1)} KB`); };
  const row = (items) => { const h = Math.max(...items.map((g) => g.length)), g = canvas(items.reduce((a, i) => a + i[0].length, 0), h); let x = 0; for (const i of items) { stamp(g, i, x, h - i.length); x += i[0].length; } return g; };
  const stack = (items) => { const g = canvas(items[0][0].length, items.reduce((a, i) => a + i.length, 0)); let y = 0; for (const i of items) { stamp(g, i, 0, y); y += i.length; } return g; };
  const meta = { moods: MOODS, cast: CHARACTERS, forms: FORMS, colours: Object.keys(COLOURS), objects: Object.keys(OBJECTS), glyphs: glyphs(), home: {}, worlds: {} };

  if (!only || only === "small") {
    save("cast", castSheet());
    for (const [id, g] of Object.entries(heroSheets())) save(`hero-${id}`, g);
    for (const id of Object.keys(SETS)) save(`pieces-${id}`, setSheet(id));
    for (const id of Object.keys(BOARDS)) save(`board-${id}`, boardSheet(id));
    for (const size of [12, 16, 24]) save(`objects-${size}`, row(Object.entries(OBJECTS).map(([k, o]) => draw(o, size, k === "book" ? { turn: -0.35 } : {}))));
    save("crests", row(RANKS.map((r) => crest(r))));
    save("capsules", row(["sky", "jade", "violet", "gold"].map((r) => draw(capsule(r), 32))));
    const scale = 2.04; save("machine", trim(draw(MACHINE.map((p) => ({ ...p, shape: (a, b, c) => p.shape(a * scale, b * scale, c * scale) / scale })), 72, { tilt: 10 })));
    save("stones", row([stone("silver"), stone("gold"), stone("jade")])); save("gates", row([gate("silver", "coal"), gate("ivory", "sun")]));
  }
  if (!only || only === "home") {
    const skies = [];
    for (const [id, P] of Object.entries(TIMES)) {
      const h = home(P); save(`home-${id}-sky`, h.sky); save(`home-${id}-back`, h.back); save(`home-${id}-water`, stack(h.water.frames)); save(`home-${id}-shore`, h.shore);
      skies.push(row([[58, 3], [34, 4], [40, 5], [22, 6]].map(([w, s]) => { const g = canvas(60, 24), c = cloud(P, w, s, 4); stamp(g, c, 0, 24 - c.length); return g; })));
      if (id === "dusk") save("flags", stack(h.flags.frames));
      meta.home = { size: h.size, water: [h.water.at[1], h.water.frames[0].length], flags: [...h.flags.at, h.flags.frames[0][0].length, h.flags.frames[0].length], hero: h.hero, lamp: h.lamp };
    }
    save("clouds", stack(skies));
  }
  if (!only || only === "worlds") {
    ["meadow", "forest", "autumn", "snow"].forEach((id, i) => { const w = W.world(id, [9, 9, 8, 8][i], 11 + i * 7); save(`world-${id}`, w.art); meta.worlds[id] = { height: w.art.length, stops: w.stops }; });
    ["citadel", "crystal", "stones"].forEach((id, i) => save(`stage-${id}`, W.stage(id, 60 + i * 5)));
  }
  const file = join(OUT, "atlas.json");
  if (only) { const old = JSON.parse(readFileSync(file, "utf8")); for (const k of ["home", "worlds"]) if (!Object.keys(meta[k]).length) meta[k] = old[k]; }
  writeFileSync(file, JSON.stringify(meta, null, 1) + "\n");
  writeFileSync(join(OUT, "painted.json"), JSON.stringify({ sources: sources(), files: onFile() }, null, 1) + "\n");
  console.log(`${(total / 1024).toFixed(0)} KB in all`);
}
