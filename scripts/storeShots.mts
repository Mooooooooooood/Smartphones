/**
 * Pictures of the running app: for the store page (docs/store/pictures) and for the web's install prompt (public/screenshots).
 * Needs an export first (`npm run build:static`). Run: `npm run shots`, or `npm run shots -- iphone-6.9` for one size.
 */
import { mkdirSync, rmSync } from "node:fs";
import type { BrowserContextOptions } from "playwright";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Character, scenery, type Mood } from "@/components/ui/art";
import { launch, serveOut } from "./browser.mts";
import { PICTURES, SIZES } from "./storePictures.mts";
import { STATES, newPage, reach } from "./uiStates.mts";

const only = process.argv.slice(2);
const { url, close } = await serveOut();
const browser = await launch();

/** The screen itself, ready to be photographed. A state that can't be reached ends the run. */
async function open(name: string, options: BrowserContextOptions) {
  const state = STATES.find((s) => s.name === name);
  if (!state) throw new Error(`There is no screen “${name}”.`);
  const page = await newPage(browser, state, options);
  await reach(page, url, state);
  if (state.time) await page.evaluate((time) => { document.documentElement.dataset.time = time; }, state.time);
  await page.waitForTimeout(300);
  return page;
}

for (const [size, [wide, high, scale, zoom = scale, room = wide / scale]] of Object.entries(SIZES)) {
  if (only.length && !only.includes(size)) continue;
  const folder = `docs/store/pictures/${size}`, width = wide / scale, height = high / scale;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  for (const [i, { words, state, art, mirrored, who, mood }] of PICTURES.entries()) {
    // The app in a window that stands below the words. It is laid out for exactly this room, so no pixel is stretched.
    const px = width < 600 ? 2 : 3, side = 8 * px, top = 62 * px;
    const inside = { width: Math.min(room, Math.floor((width - 2 * side) * scale / zoom)), height: Math.min(height, Math.floor((height - top - side) * scale / zoom)) };
    const left = Math.round((wide - inside.width * zoom) / 2) / scale;
    const app = await open(state, { viewport: inside, deviceScaleFactor: zoom });
    const screen = (await app.screenshot()).toString("base64");
    await app.context().close();
    const page = await open("about", { viewport: { width, height }, deviceScaleFactor: scale });
    await page.evaluate((html) => { document.body.innerHTML = html; }, renderToStaticMarkup(
      h("div", { style: { "--px": `${px}px`, position: "fixed", inset: 0, overflow: "clip" } as object },
        h("i", { className: scenery(art).className, style: { ...scenery(art).style, "--px": `${width < 864 ? px : 4}px`, position: "absolute", inset: 0, backgroundPosition: mirrored ? `max(-66 * var(--px), ${width}px - 288 * var(--px)) 0` : "0 0", scale: mirrored ? "-1 1" : undefined } }),
        h("p", { className: "home-title", style: { fontSize: (56 / 3) * px, lineHeight: 1.08, position: "absolute", left: Math.min(left, 20 * px), top: 9 * px, width: width - Math.min(left, 20 * px) - left - 40 * px, textAlign: "left", textWrap: "balance" } }, words),
        h(Character, { who, mood: mood as Mood, style: { position: "absolute", right: left, top: top - 58 * px } }),
        h("img", { className: "box", src: `data:image/png;base64,${screen}`, style: { position: "absolute", left, top, margin: 0, width: inside.width * zoom / scale, height: inside.height * zoom / scale, maxWidth: "none" } }),
      ),
    ));
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${folder}/${String(i + 1).padStart(2, "0")}-${state}.png` });
    await page.context().close();
  }
  console.log(`${folder}: ${PICTURES.length} pictures of ${wide} × ${high}`);
}

if (!only.length) for (const [file, name] of Object.entries({ home: "home", academy: "academy", puzzles: "puzzle", play: "match" })) {
  const page = await open(name, { deviceScaleFactor: 2 });
  await page.screenshot({ path: `public/screenshots/${file}.png` });
  await page.context().close();
}
await browser.close();
close();
