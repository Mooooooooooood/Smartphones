import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_LESSONS, BOSSES } from "@/content/academy";
import { OPENINGS } from "@/content/openings";

/** Made at build time, because only then is it known which files make up a release. */
export const dynamic = "force-static";

const PAGES = [
  "/", "/about", "/academy", "/capsules", "/licences", "/offline", "/openings", "/play", "/play/review", "/privacy", "/profile", "/puzzles", "/training",
  ...ALL_LESSONS.map((l) => `/academy/${l.id}`),
  ...BOSSES.map((b) => `/academy/boss/${b.id}`),
  ...OPENINGS.map((o) => `/openings/${o.id}`),
];
const FILES = ["/manifest.webmanifest", "/favicon.ico", "/icon-192.png", "/apple-touch-icon.png", "/audio/ambient.wav"];

export function GET() {
  const root = join(/* turbopackIgnore: true */ process.cwd());
  const built = readdirSync(join(root, ".next/static"), { recursive: true, encoding: "utf8" }).filter((f) => /\.(js|css|woff2|png)$/.test(f)).map((f) => `/_next/static/${f}`);
  // The export keeps pages in folders, and a page that answers with a redirect can't be kept.
  const pages = process.env.BUILD_STATIC === "1" ? PAGES.map((p) => (p === "/" ? p : `${p}/`)) : PAGES;
  const release = `const VERSION = "${Date.now()}";\nconst PAGES = ${JSON.stringify(pages)};\nconst FILES = ${JSON.stringify([...FILES, ...built])};\n`;
  return new Response(release + readFileSync(join(root, "src/app/sw.js/worker.js"), "utf8"), { headers: { "content-type": "text/javascript; charset=utf-8" } });
}
