/** What the App Store, the press kit and the app say about Pawnquest: within Apple's limits, and true to what is in it. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { ALL_LESSONS, BOSSES, TIERS } from "@/content/academy";
import { MACHINES, PRIZES } from "@/content/capsules";
import { licences } from "@/content/licences";
import { loadPuzzles } from "@/content/puzzles";
import { OPENINGS } from "@/content/openings";
import { OPPONENTS } from "@/content/opponents";
import { CONTACT, PRIVACY } from "@/content/privacy";
import { DEVICE_KEYS } from "@/data/backupSchema";
import { PICTURES, SIZES } from "./storePictures.mts";

let passed = 0;
const failed: string[] = [];
const ok = (what: string, good: boolean, found: unknown = "") => {
  if (good) return void passed++;
  failed.push(what);
  console.log(`  ✗ ${what}`, found);
};
const read = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : "");
/** Hard line breaks in Markdown are no part of the text. */
const plain = (text: string) => text.replace(/\s+/g, " ").trim();

/* ---------- Apple's limits ---------- */

const listing = read("docs/store/LISTING.md");
/** The text to paste into a field stands in a block of its own under the field's name. */
const field = (name: string) => listing.match(new RegExp(`^## ${name}\\n[^\`]*\`\`\`\\n([\\s\\S]*?)\\n\`\`\``, "m"))?.[1] ?? "";
const size = (text: string) => Buffer.byteLength(text);

const LIMITS: Record<string, [from: number, to: number]> = { Name: [2, 30], Subtitle: [1, 30], "Promotional text": [1, 170], Keywords: [1, 100], Description: [1, 4000], "Review notes": [1, 4000] };
for (const [name, [from, to]] of Object.entries(LIMITS)) {
  const text = field(name);
  ok(`${name}: ${from} to ${to}`, text.length >= from && size(text) <= to, `${size(text)} bytes`);
}
const words = field("Keywords").split(",");
const said = `${field("Name")} ${field("Subtitle")}`.toLowerCase();
ok("keywords: no space after a comma, none twice", words.every((w) => w === w.trim() && /^[a-z ]+$/.test(w)) && new Set(words).size === words.length, words);
ok("keywords: none that the name or the subtitle holds already", words.every((w) => !said.split(/[^a-z]+/).includes(w)), words.filter((w) => said.includes(w)));
const everything = Object.keys(LIMITS).filter((n) => n !== "Review notes").map(field).join("\n");
ok("no other platform, app or brand, no price, no rank", !/android|google|play store|lichess|duolingo|chess\.com|chesskid|\$|€|\bfree\b|#1|\bbest\b|number one|award/i.test(everything), everything.match(/android|google|lichess|duolingo|chess\.com|\$|\bfree\b|#1|\bbest\b/gi));
ok("nobody is promised a title or a date", !/grandmaster|\bmaster\b|\bpro\b|professional|guarantee|in \d+ (days|weeks)/i.test(everything), everything.match(/grandmaster|\bmaster\b|\bpro\b|guarantee/gi));

/* ---------- the numbers ---------- */

const { puzzles } = await loadPuzzles();
const THERE: Record<string, number> = { lessons: ALL_LESSONS.length, worlds: TIERS.length, trials: BOSSES.length, rivals: OPPONENTS.length, puzzles: puzzles.length, openings: OPENINGS.length, repertoires: OPENINGS.length, prizes: PRIZES.length, machines: MACHINES.length };
const NUMBERS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const claim = new RegExp(`(more than |over )?\\b(\\d[\\d,]*|${NUMBERS.slice(2).join("|")}) (?:(?!${NUMBERS.slice(2).join("|")})[a-z-]+ ){0,2}?(${Object.keys(THERE).join("|")})\\b`, "gi");
const readme = read("README.md");
const TEXTS: Record<string, string> = {
  "docs/store/LISTING.md": listing,
  "docs/store/ANSWERS.md": read("docs/store/ANSWERS.md"),
  "docs/PRESS.md": read("docs/PRESS.md"),
  "README.md, What's in it": readme.slice(readme.indexOf("### What's in it"), readme.indexOf("### Known issues")),
  "src/app/layout.tsx": read("src/app/layout.tsx"),
  "src/app/about/page.tsx": read("src/app/about/page.tsx"),
  "public/manifest.webmanifest": read("public/manifest.webmanifest"),
};
let claims = 0;
for (const [where, text] of Object.entries(TEXTS)) {
  ok(`${where} is there`, text.length > 0);
  for (const [all, more, number, what] of plain(text).matchAll(claim)) {
    const n = NUMBERS.includes(number.toLowerCase()) ? NUMBERS.indexOf(number.toLowerCase()) : Number(number.replace(/,/g, "")), real = THERE[what.toLowerCase()];
    claims++;
    ok(`${where}: “${all}”`, more ? n < real && n >= real * 0.95 : n === real, `there are ${real}`);
  }
}
ok("there are numbers to compare", claims >= 12, claims);

/* ---------- promises ---------- */

const source = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, read(`src/${f}`)] as const);
for (const [f, text] of source) ok(`src/${f} announces nothing that isn't there`, !/coming soon|(against|challenge|meet) real players|multiplayer|leaderboard|\bgems?\b|stay tuned|original puzzles/i.test(text), text.match(/coming soon|real players|multiplayer|leaderboard|\bgems?\b|stay tuned|original puzzles/gi));

/* ---------- the privacy policy ---------- */

const policy = plain(read("docs/store/PRIVACY.md"));
for (const [title, text] of PRIVACY.parts) ok(`the policy's part “${title}” reads the same in the app and on paper`, policy.includes(`## ${title} ${text}`));
ok("so does its date", policy.includes(PRIVACY.date));
const STAYS: Record<string, string> = { "tabiya-theme": "time of day", "rang-sound": "sound", "rang-sound-mig": "sound", "rang-volume": "sound", "rang-music": "music", "rang-music-volume": "music", "rang-haptics": "vibration", "rang-font": "letters" };
const deleting = PRIVACY.parts.find(([title]) => title === "Deleting everything")![1];
for (const key of DEVICE_KEYS) ok(`the policy says that a reset leaves ${key} alone`, STAYS[key] !== undefined && new RegExp(`stay[^.]*${STAYS[key]}`).test(deleting), deleting);
const settings = read("src/features/settings/SettingsSheet.tsx");
ok("it names buttons that exist", [">Export<", ">Reset all progress<"].every((b) => settings.includes(b.slice(0, -1)) || settings.includes(b)));
ok("the only file the app loads by itself is its own tune", /const SRC = "\/audio\//.test(read("src/lib/music.ts")) && read("src/lib/music.ts").match(/\bfetch\(/g)?.length === 1 && read("src/lib/music.ts").includes("fetch(SRC)"));
ok("the app itself sends nothing", source.filter(([f]) => f !== "lib/music.ts").every(([f, text]) => !/\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|new EventSource/.test(text) || f.startsWith("app/sw.js")), source.filter(([, text]) => /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/.test(text)).map(([f]) => f));

/* ---------- the pictures ---------- */

ok("six to ten pictures, each with a short line that nobody has to scroll for", PICTURES.length >= 6 && PICTURES.length <= 10 && PICTURES.every((p) => p.words.length <= 36), PICTURES.map((p) => p.words.length));
const told = [...listing.slice(listing.indexOf("## Pictures")).matchAll(/^\d+\. “(.+)”/gm)].map(([, words]) => words);
ok("LISTING.md names them in their order", told.join() === PICTURES.map((p) => p.words).join(), told);
for (const [size, [width, height]] of Object.entries(SIZES)) {
  const folder = `docs/store/pictures/${size}`, files = existsSync(folder) ? readdirSync(folder).sort() : [];
  ok(`${size}: one picture for each line`, files.join() === PICTURES.map((p, i) => `${String(i + 1).padStart(2, "0")}-${p.state}.png`).join(), files);
  // The head of a PNG: width, height, bits, kind of colour. Kind 2 is red, green and blue; App Store Connect refuses transparency.
  for (const file of files) { const png = readFileSync(`${folder}/${file}`); ok(`${size}/${file}: ${width} × ${height}, not transparent`, png.readUInt32BE(16) === width && png.readUInt32BE(20) === height && png[24] === 8 && png[25] === 2, [png.readUInt32BE(16), png.readUInt32BE(20), png[25]]); }
}

/* ---------- the licences of what others made ---------- */

const swift = [...read("ios/App/CapApp-SPM/Package.swift").matchAll(/path: "[^"]*?(?:symlinks\/|node_modules\/@)capacitor[-/](\w+)"/g)].map(([, name]) => `@capacitor/${name}`);
const shipped = [...Object.keys(JSON.parse(read("package.json")).dependencies), "@capacitor/core", ...swift];
const texts = licences();
ok("the Swift packages are found", swift.length >= 2, swift);
for (const name of shipped) {
  const { version } = JSON.parse(read(`node_modules/${name}/package.json`)), named = `${name} ${version}`;
  const has = texts.find((l) => l.names.includes(named));
  ok(`${named}: its licence is in the app`, has !== undefined && /copyright/i.test(has.text) && has.text.length > 900, has?.text.length);
}
const old = read("node_modules/next/dist/build/polyfills/polyfill-nomodule.js").match(/version:"([\d.]+)",mode:"global"/)?.[1]; // Next.js ships it for old browsers, without a package of its own
ok(`core-js ${old}: its licence is in the app`, texts.some((l) => l.names.includes(`core-js ${old}`) && /Copyright \(c\) 2014-2024 Denis Pushkarev/.test(l.text)));
const fonts = [...read("src/app/layout.tsx").matchAll(/= (\w+)\(\{ subsets/g)].map(([, name]) => name.replace("_", " "));
for (const font of fonts) ok(`${font}: its licence is in the app`, texts.some((l) => l.names.includes(font) && /SIL OPEN FONT LICENSE Version 1\.1/.test(l.text) && /Copyright 2023/.test(l.text)));
ok("the typeface is found", fonts.length === 2, fonts);

if (!CONTACT) console.log("  … still to come from the owner: an address for questions (src/content/privacy.ts)");
console.log(`\n${passed} passed, ${failed.length} failed (${claims} numbers compared)`);
if (failed.length) process.exit(1);
console.log("✓ The texts fit the App Store and the app");
