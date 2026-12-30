/**
 * Pictures of the real app for the web's install prompt, listed in `public/manifest.webmanifest`.
 * Needs an export first (`npm run build:static`). Run: `npm run shots`
 */
import { launch, serveOut } from "./browser.mts";
import { STATES, newPage, reach } from "./uiStates.mts";

const SHOTS = { home: "home", academy: "academy", puzzles: "puzzle", play: "match" };

const { url, close } = await serveOut();
const browser = await launch();
for (const [file, name] of Object.entries(SHOTS)) {
  const state = STATES.find((s) => s.name === name)!;
  const page = await newPage(browser, state, { deviceScaleFactor: 2 });
  await reach(page, url, state);
  await page.screenshot({ path: `public/screenshots/${file}.png` });
  await page.context().close();
}
await browser.close();
close();
