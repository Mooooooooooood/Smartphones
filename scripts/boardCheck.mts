/**
 * What a finger does on the board, tried with real touches in the exported app.
 *
 *   npx tsx scripts/boardCheck.mts
 *
 * Needs an export first (`npm run build:static`). Exits 1 when a check fails.
 */
import { launch, returningPlayer, serveOut } from "./browser.mts";

let failed = 0, count = 0;
function check(name: string, ok: boolean, seen?: unknown) {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(seen)}`}`);
}

const server = await serveOut();
const browser = await launch();
const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await returningPlayer(context);

/** The practice board, where one person moves both sides, with a clock that only runs when told to. */
async function practice() {
  const page = await context.newPage();
  await page.clock.install();
  await page.goto("/play/");
  await page.getByText("Practice Board").tap();
  await page.locator('[data-square="a1"]').waitFor();
  await page.waitForTimeout(300);
  const a1 = (await page.locator('[data-square="a1"]').boundingBox())!;
  const tap = (square: string) => page.touchscreen.tap(a1.x + a1.width * (square.charCodeAt(0) - 96.5), a1.y - a1.height * (Number(square[1]) - 1.5));
  const moves = () => page.locator("main").innerText().then((text) => text.match(/\b(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]|O-O(?:-O)?)[+#]?\b/g)?.join(" ") ?? "");
  return { page, tap, moves };
}

{
  const { page, tap, moves } = await practice();
  await tap("e2"); await tap("e4");
  await page.clock.runFor(1000);
  await page.clock.pauseAt(new Date(Date.now() + 60_000)); // from here on a sliding piece never arrives
  await tap("d7"); await tap("d5");
  await page.waitForTimeout(300);
  await tap("e4"); await tap("d5");
  await page.clock.runFor(1000);
  await page.waitForTimeout(100);
  check("a tap on the square where a piece is still arriving counts", /exd5/.test(await moves()), await moves());
  await page.clock.resume();
  await page.getByRole("navigation").getByRole("link", { name: "Home" }).tap();
  const quests = await page.getByText(/\d\/3 quests done/).innerText();
  check("a few moves alone don't finish the quest \"Play a Match\"", quests.startsWith("0/3"), quests);
}

await browser.close();
server.close();
console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} of ${count}`);
process.exit(failed ? 1 : 0);
