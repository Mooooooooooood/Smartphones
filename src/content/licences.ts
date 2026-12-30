import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** All that a build's source maps name, Tailwind's base styles and the Swift packages. Their terms ask that their text comes along. */
const PACKAGES = [
  "next", "react", "react-dom", "scheduler", "next/dist/compiled/react-server-dom-turbopack", "next/dist/compiled/process", "@swc/helpers",
  "zustand", "dexie", "chess.js", "tailwindcss", "@capacitor/core", "@capacitor/ios", "@capacitor/haptics",
];

/** Read while the app is built, so names, versions and terms are those of what is installed. Equal texts are shown once. */
export function licences(): { names: string[]; text: string }[] {
  const root = join(/* turbopackIgnore: true */ process.cwd());
  // Next.js ships core-js for old browsers without its licence. The file itself says which version it is.
  const old = /version:"([\d.]+)",mode:"global"/.exec(readFileSync(join(root, "node_modules/next/dist/build/polyfills/polyfill-nomodule.js"), "utf8"))?.[1];
  const found = new Map<string, string[]>([[readFileSync(join(root, "src/content/OFL.txt"), "utf8"), ["Jersey 10", "Jersey 15"]], [readFileSync(join(root, "src/content/core-js.txt"), "utf8"), [`core-js ${old}`]]]);
  for (const path of PACKAGES) {
    const folder = join(root, "node_modules", path);
    const { name, version = "" } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    const text = readdirSync(folder).filter((f) => /^(notice|licen[cs]e)/i.test(f)).sort().reverse().map((f) => readFileSync(join(folder, f), "utf8")).join("\n\n");
    if (!text) throw new Error(`${path} has no licence file`);
    found.set(text, [...(found.get(text) ?? []), `${name} ${version}`.trim()]);
  }
  return [...found].map(([text, names]) => ({ names, text }));
}
