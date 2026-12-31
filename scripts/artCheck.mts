/**
 * The art: one drawing system in the app, files that match what the scripts paint,
 * and pieces, marks and digits that everybody can tell apart on every board.
 * Run: npm run test:art
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { MARK_FILL } from "@/components/ui/Board";
import atlas from "@/art/atlas.json";
import painted from "@/art/painted.json";
import { contrast, onFile, sources } from "./art/build.mjs";
import { crop } from "./art/lib.mjs";
import { MARKS } from "./art/marks.mjs";
import { BOARDS, boardSheet, PIECES, SETS, setSheet } from "./art/pieces.mjs";

let pass = 0;
let fail = 0;
/** Passes when nothing is on the list of offenders. */
function none(what: string, offenders: string[]) {
  if (!offenders.length) return void pass++;
  fail++;
  console.error(`✗ ${what}: ${offenders.slice(0, 6).join("; ")}${offenders.length > 6 ? ` and ${offenders.length - 6} more` : ""}`);
}
type Picture = (string | null)[][];

// ---- The files are what the scripts paint ----
none("scripts/art has changed since the pictures were painted, run `npm run art`", painted.sources === sources() ? [] : ["scripts/art"]);
const now = onFile() as Record<string, string>;
const then = painted.files as Record<string, string>;
none("a file in src/art was not written by `npm run art`", [...new Set([...Object.keys(now), ...Object.keys(then)])].filter((f) => now[f] !== then[f]));
/** Our own PNGs back into rows of colours: one palette, no filters. */
function readPng(name: string): Picture {
  const b = readFileSync(`src/art/${name}.png`);
  const part: Record<string, Buffer> = {};
  for (let at = 8; at < b.length; at += 12 + b.readUInt32BE(at)) part[b.toString("latin1", at + 4, at + 8)] = b.subarray(at + 8, at + 8 + b.readUInt32BE(at));
  const [w, h, raw] = [part.IHDR.readUInt32BE(0), part.IHDR.readUInt32BE(4), inflateSync(part.IDAT)];
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => { const i = raw[y * (w + 1) + 1 + x]; return i ? `#${part.PLTE.toString("hex", i * 3, i * 3 + 3)}` : null; }));
}
const sets = Object.fromEntries(Object.keys(SETS).map((id) => [id, setSheet(id) as Picture]));
const boards = Object.fromEntries(Object.keys(BOARDS).map((id) => [id, boardSheet(id) as Picture]));
none("a sheet differs from what the scripts paint now", [...Object.entries(sets).map(([id, p]) => [`pieces-${id}`, p]), ...Object.entries(boards).map(([id, p]) => [`board-${id}`, p])].filter(([f, p]) => JSON.stringify(readPng(f as string)) !== JSON.stringify(p)).map(([f]) => String(f)));
none("the art is larger than 1 MB", readdirSync("src/art").reduce((n, f) => n + statSync(`src/art/${f}`).size, 0) > 1024 * 1024 ? ["src/art"] : []);

// ---- One drawing system ----
const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ f, code: readFileSync(`src/${f}`, "utf8") }));
const words = files.map(({ f, code }) => ({ f, code: code.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "") }));
none("a picture character or an emoji stands in the app instead of an icon", words.flatMap(({ f, code }) => [...code.matchAll(/[\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff\ufe0f]|[\u{1f000}-\u{1faff}]/gu)].map((m) => `${f} ${m[0]}`)));
none("something besides the sign set and the graph of a game is drawn by hand", files.filter(({ f, code }) => /<svg|<canvas/.test(code) && !/components\/ui\/art\.tsx$|features\/play\/ReviewScreen\.tsx$/.test(f)).map(({ f }) => f));
none("another board library or icon set is installed", Object.keys(JSON.parse(readFileSync("package.json", "utf8")).dependencies).filter((d) => /chessboard|icon|lucide|emoji/.test(d)));
none("an icon is asked for that nobody has painted", files.flatMap(({ f, code }) => [...code.matchAll(/<Icon name="(\w+)"|\bicon: "(\w+)"/g)].map((m) => m[1] ?? m[2]).filter((n) => !atlas.objects.includes(n)).map((n) => `${f} ${n}`)));

// ---- Everybody can tell it apart ----
const INK = "#1a1030"; // the dark line around every mark
const commonest = (p: Picture) => { const n = new Map<string, number>(); for (const c of p.flat()) if (c) n.set(c, (n.get(c) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0][0]; };
const middle = (colours: string[]) => colours.sort((a, b) => contrast(a, "#000000") - contrast(b, "#000000"))[colours.length >> 1];
const squares = Object.fromEntries(Object.entries(boards).map(([id, p]) => [id, [commonest(crop(p, 0, 0, 108, 27)), commonest(crop(p, 108, 0, 108, 27))]]));
/** Outline and body of one side's men, each as its middle colour. */
const look = (sheet: Picture, y: number) => {
  const rim: string[] = [], body: string[] = [];
  [...PIECES].forEach((_, i) => { const man: Picture = crop(sheet, i * 24, y, 24, 32); man.forEach((r, j) => r.forEach((c, x) => { if (c) ([[x - 1, j], [x + 1, j], [x, j - 1], [x, j + 1]].some(([a, b]) => !man[b]?.[a]) ? rim : body).push(c); })); });
  return { rim: middle(rim), body: middle(body) };
};
const LOW = 3; // WCAG 1.4.11, for shapes
const faint: string[] = [], alike: string[] = [];
let worst = 21;
for (const [set, sheet] of Object.entries(sets)) {
  const men = { White: look(sheet, 0), Black: look(sheet, 64) };
  if (contrast(men.White.body, men.Black.body) < LOW) alike.push(`${set} ${contrast(men.White.body, men.Black.body).toFixed(2)}`);
  for (const [side, { rim, body }] of Object.entries(men)) for (const [board, both] of Object.entries(squares)) both.forEach((square, dark) => {
    const best = Math.max(contrast(rim, square), contrast(body, square));
    worst = Math.min(worst, best);
    if (best < LOW) faint.push(`${side}'s ${set} men on ${board}'s ${dark ? "dark" : "light"} squares ${best.toFixed(2)}`);
  });
}
none(`a piece is fainter than ${LOW}:1 on a square`, faint);
none(`the two sides of a set are less than ${LOW}:1 apart in brightness`, alike);
none("a board's digits are fainter than 4.5:1", Object.entries(atlas.boards).flatMap(([id, both]) => both.map(([ground, ink], i) => [`${id} ${i ? "dark" : "light"}`, contrast(ground, ink)] as const)).filter(([, c]) => c < 4.5).map(([w, c]) => `${w} ${c.toFixed(2)}`));
none("a digit is fainter than 4.5:1 on a marked square", Object.entries(MARK_FILL).flatMap(([name, fills]) => fills!.map((c) => [`${name} ${c}`, contrast(c, "#0a0720")] as const)).filter(([, c]) => c < 4.5).map(([w, c]) => `${w} ${c.toFixed(2)}`));
none(`a mark is fainter than ${LOW}:1 on its square`, Object.entries(MARKS as Record<string, Picture>).flatMap(([name, p]) => {
  const colour = commonest(p.map((r) => r.map((c) => (c === INK ? null : c))));
  const under = MARK_FILL[name as keyof typeof MARK_FILL] ? [MARK_FILL[name as keyof typeof MARK_FILL]!] : Object.values(squares);
  return under.flat().filter((c) => Math.max(contrast(colour, c), contrast(INK, c)) < LOW || contrast(colour, INK) < LOW).map((c) => `${name} on ${c}`);
}));
none("two marks have the same shape", Object.entries(MARKS as Record<string, Picture>).filter(([name, p], i, all) => all.slice(0, i).some(([, q]) => JSON.stringify(p.map((r) => r.map(Boolean))) === JSON.stringify(q.map((r) => r.map(Boolean))))).map(([name]) => name));

console.log(`${pass} passed, ${fail} failed (${Object.keys(sets).length} sets on ${Object.keys(boards).length} boards, faintest ${worst.toFixed(2)}:1)`);
if (fail) process.exit(1);
console.log("✓ The art holds together");
