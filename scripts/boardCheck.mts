/**
 * What a finger, a mouse, a keyboard and a screen reader do on the board, tried in the exported app.
 *
 *   npx tsx scripts/boardCheck.mts
 *
 * Needs an export first (`npm run build:static`). Exits 1 when a check fails.
 */
import type { Page } from "playwright";
import { launch, returningPlayer, serveOut } from "./browser.mts";
import { play, STATES } from "./uiStates.mts";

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
  await page.getByRole("button", { name: /^Practice board/ }).tap();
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
  await page.getByRole("button", { name: "Leave the board" }).tap();
  await page.getByRole("navigation").getByRole("link", { name: "Home" }).tap();
  const quests = await page.getByText(/\d\/3 quests done/).innerText();
  check("a few moves alone don't finish the quest \"Play a Match\"", quests.startsWith("0/3"), quests);
}

/** A board of its own, because the practice board remembers its last game. */
async function board(...line: string[]) {
  const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 }, hasTouch: true });
  await returningPlayer(context);
  const page = await context.newPage();
  await page.goto("/play/");
  await page.getByRole("button", { name: /^Practice board/ }).click();
  for (const uci of line) await play(page, uci);
  await page.waitForTimeout(300);
  const a1 = (await page.locator('[data-square="a1"]').boundingBox())!;
  return {
    page,
    middle: (square: string) => ({ x: a1.x + a1.width * (square.charCodeAt(0) - 96.5), y: a1.y - a1.height * (Number(square[1]) - 1.5) }),
    name: (square: string) => page.locator(`[data-square="${square}"]`).getAttribute("aria-label"),
    said: () => page.locator("main p[aria-live]").last().innerText(),
  };
}
/** A finger that goes down, wanders and lifts, sent as the browser gets it from a real screen. */
async function swipe(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: { x: number; y: number }) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
  await send("touchStart", from);
  for (let i = 1; i <= 8; i++) await send("touchMove", { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 });
  await send("touchEnd");
  await page.waitForTimeout(300);
}

await Promise.all([
  (async () => {
    const { page, middle, name, said } = await board();
    const start = middle("g1");
    await swipe(page, start, { x: start.x + 6, y: start.y - 5 });
    check("a tap that drifts by 8 px still picks the piece up", (await name("g1")) === "g1, white knight, selected", await name("g1"));
    await swipe(page, middle("e2"), middle("e4"));
    check("a finger drags a pawn to e4, and the page stays where it is", (await name("e4")) === "e4, white pawn" && (await page.evaluate(() => scrollY)) === 0, [await name("e4"), await page.evaluate(() => scrollY)]);
    await swipe(page, middle("d7"), { x: 200, y: 20 });
    check("a piece dropped beside the board goes back", (await name("d7")) === "d7, black pawn", await name("d7"));
    await swipe(page, middle("d7"), middle("d3"));
    check("a piece dropped on a wrong square goes back", (await name("d7")) === "d7, black pawn" && (await name("d3")) === "d3, empty", [await name("d7"), await name("d3")]);
    const [from, to] = [middle("d7"), middle("d5")];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    check("a mouse drags as well", (await name("d5")) === "d5, black pawn", await name("d5"));
    check("the move is announced", (await said()) === "Black pawn from d7 to d5.", await said());
  })(),
  (async () => {
    const { page, name, said } = await board();
    const keys = async (...all: string[]) => { for (const key of all) await page.keyboard.press(key); };
    await page.locator('[data-square][tabindex="0"]').focus();
    check("the keyboard reaches the board as one stop", (await page.locator('[data-square][tabindex="0"]').count()) === 1, await page.locator('[data-square][tabindex="0"]').count());
    await keys("Enter");
    const [picked, target] = [await name("e2"), await name("e4")];
    check("a picked piece and its squares say so", picked === "e2, white pawn, selected" && target === "e4, empty, possible move", [picked, target]);
    await keys("Escape");
    check("Escape puts it down", (await name("e2")) === "e2, white pawn", await name("e2"));
    await keys("ArrowLeft", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowRight", "Enter", "ArrowUp", "ArrowUp", "ArrowLeft", "Enter");
    check("arrows and Enter play the knight to f3", (await name("f3")) === "f3, white knight" && (await said()) === "White knight from g1 to f3.", [await name("f3"), await said()]);
  })(),
  (async () => {
    const { page, name, said } = await board("a2a4", "b7b5", "a4b5", "a7a6", "b5a6", "h7h6", "a6a7", "h6h5");
    for (const square of ["a7", "b8"]) await page.locator(`[data-square="${square}"]`).click();
    const choice = page.getByRole("dialog", { name: "Your pawn becomes a new piece" });
    await choice.getByRole("button", { name: "Take the move back" }).click();
    check("a pawn on the last rank can still go back", (await name("a7")) === "a7, white pawn" && (await name("b8")) === "b8, black knight", [await name("a7"), await name("b8")]);
    for (const square of ["a7", "b8"]) await page.locator(`[data-square="${square}"]`).click();
    await choice.getByRole("button", { name: "knight" }).click();
    check("it becomes the piece that the player picks", (await name("b8")) === "b8, white knight" && (await said()) === "White pawn from a7 to b8, takes a knight, becomes a knight.", [await name("b8"), await said()]);
  })(),
  (async () => {
    const context = await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 } });
    await returningPlayer(context);
    const page = await context.newPage();
    const { path, go } = STATES.find((s) => s.name === "lesson-board-demo")!;
    await page.goto(path);
    await go?.(page);
    const picture = await page.locator(".board").getAttribute("aria-label");
    check("a board to look at is one picture that reads out where everything stands", (await page.locator('.board[role="img"]').count()) === 1 && /White: .*Black: /.test(picture ?? "") && (await page.locator(".board button").count()) === 0, picture);
  })(),
]);

await browser.close();
server.close();
console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED: ${count} of ${count}`);
process.exit(failed ? 1 : 0);
