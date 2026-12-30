/**
 * Plays like somebody who sees nothing: knows only what the browser's accessibility tree says, and acts only on what it
 * finds there by name. No positions, no colours, no selectors. The tree is what VoiceOver reads; its own voice needs a phone.
 *   npm run check:voice              lessons, a puzzle and a match by names alone, and every window of the app
 *   npm run check:voice -- --read    prints what was read out as well
 */
import { Chess } from "chess.js";
import type { CDPSession, Page } from "playwright";
import { lessonById } from "@/content/academy";
import { PIECE_NAMES, SIDE_NAMES } from "@/domain/chess/men";
import { searchBestMove } from "@/domain/chess/search";
import { strongest } from "@/domain/academy/endgames";
import { warning } from "@/domain/puzzles/explain";
import { answer, begin, way, type Task } from "@/domain/training/task";
import { climbSet } from "@/domain/training/ladder";
import { launch, serveOut } from "./browser.mts";
import { book, lessonAt, newPage, reach, STATES, type State } from "./uiStates.mts";

const READ = process.argv.includes("--read");
let failed = 0, passed = 0;
function check(name: string, ok: boolean, seen?: unknown) {
  if (ok) passed++; else failed++;
  if (!ok || READ) console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(seen)?.slice(0, 900)}`}`);
}

interface Said { role: string; name: string; id: number; off: boolean; here: boolean; parent?: string }
/** Read as one thing, whatever lies inside. */
const WHOLE = new Set(["button", "link", "radio", "tab", "switch", "checkbox", "image", "img", "meter", "progressbar", "textbox", "slider"]);
const FILES = "abcdefgh";
/** The part of a FEN that says where everything stands. */
const placed = (fen: string) => fen.split(" ")[0];

/** Ears and one finger. */
async function listener(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  /** Everything there is to read, in order. */
  async function all(): Promise<Said[]> {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const byId = new Map(nodes.map((n) => [n.nodeId, n])), out: Said[] = [];
    (function walk(n: (typeof nodes)[number] | undefined, here = false): void {
      if (!n) return;
      const role = String(n.role?.value), name = String(n.name?.value ?? ""), is = (what: string) => Boolean(n.properties?.find((p) => p.name === what)?.value.value);
      here ||= is("focused") && role !== "RootWebArea";
      const whole = !n.ignored && WHOLE.has(role), last = out.at(-1);
      if (!n.ignored && role === "StaticText" && last?.role === role && last.parent === n.parentId) last.name += name; // iOS joins the pieces of a sentence, too
      else if (!n.ignored && name.trim() && (whole || role === "StaticText")) out.push({ role, name, id: n.backendDOMNodeId!, off: is("disabled"), here, parent: n.parentId });
      if (!whole) n.childIds?.forEach((id) => walk(byId.get(id), here));
    })(nodes[0]);
    return out.map((s) => ({ ...s, name: s.name.replace(/\s+/g, " ").trim() }));
  }
  const same = (name: string | RegExp, said: string) => (typeof name === "string" ? said === name : name.test(said));
  async function until<T>(what: string, look: () => Promise<T | undefined | false | null>, ms = 8000): Promise<T> {
    for (let left = ms; left > 0; left -= 60) {
      const found = await look();
      if (found) return found;
      await page.waitForTimeout(60);
    }
    throw new Error(`Never heard: ${what}. Instead: ${(await all()).filter((s) => !/^[a-h][1-8], /.test(s.name)).map((s) => s.name).join(" | ").slice(0, 600)}`);
  }
  const find = (name: string | RegExp) => until(String(name), async () => (await all()).find((s) => WHOLE.has(s.role) && !s.off && same(name, s.name)));
  /** Activates it, like a double tap anywhere on the screen: a click without a finger on the thing itself. */
  async function press(name: string | RegExp) {
    const { id } = await find(name);
    const { object } = await cdp.send("DOM.resolveNode", { backendNodeId: id });
    await cdp.send("Runtime.callFunctionOn", { objectId: object.objectId, functionDeclaration: "function () { this.click(); }" });
  }
  /** Where the pieces stand: from the sentence about the board, and from the names of the squares if it can be played on. Both have to tell the same. */
  async function position() {
    const heard = await all(), row = (at: Record<string, string>) => [8, 7, 6, 5, 4, 3, 2, 1].map((r) => [...FILES].map((f) => at[f + r] ?? "1").join("").replace(/1+/g, (x) => String(x.length))).join("/");
    const sentence = heard.map((s) => /White: (.*?)\. Black: (.*?)\.$/.exec(s.name)).find(Boolean);
    if (!sentence) return null;
    const told = row(Object.fromEntries(["white", "black"].flatMap((side, i) => [...sentence[i + 1].matchAll(/([a-z]{4,}?)s? ((?:[a-h][1-8](?:, )?)+)/g)].flatMap(([, piece, at]) => at.match(/[a-h][1-8]/g)!.map((sq) => [sq, letter(side, piece)])))));
    const squares = heard.map((s) => /^([a-h][1-8]), (?:(white|black) (\w+)|empty)/.exec(s.name)).filter(Boolean);
    if (!squares.length) return told;
    const seen = row(Object.fromEntries(squares.filter((m) => m![3]).map((m) => [m![1], letter(m![2], m![3])])));
    return squares.length === 64 && seen === told ? told : null;
  }
  const letter = (side: string, piece: string) => {
    const kind = Object.entries(PIECE_NAMES).find(([, name]) => name === piece)![0];
    return side === SIDE_NAMES.w.toLowerCase() ? kind.toUpperCase() : kind;
  };
  /** Waits until the names of the squares tell this position, whole and right. */
  const stands = (fen: string) => until(`the position ${placed(fen)}`, async () => (await position()) === placed(fen));
  /** What the page announced or put the reading position on since the last time. */
  const news = () => page.evaluate(() => (window as unknown as { said: string[] }).said.splice(0));
  return { page, all, find, press, position, stands, until, news };
}
type Ears = Awaited<ReturnType<typeof listener>>;

/** In the page: keeps every announcement and every place the reading jumps to. And Safari's habit: a tapped button doesn't get the focus. */
const EARS = `
  window.said = [];
  const hear = (text) => { text = (text || "").replace(/\\s+/g, " ").trim(); if (text && window.said.at(-1) !== text) window.said.push(text); };
  new MutationObserver((all) => { for (const region of new Set(all.map((m) => (m.target.nodeType === 1 ? m.target : m.target.parentElement)).flatMap((el) => [el && el.closest("[aria-live], [role=status], [role=alert]"), ...all.flatMap((m) => [...m.addedNodes]).filter((n) => n.nodeType === 1).flatMap((n) => [n, ...n.querySelectorAll("*")]).filter((n) => n.matches("[aria-live], [role=status], [role=alert]"))]))) if (region && region.isConnected) hear(region.innerText); }).observe(document, { subtree: true, childList: true, characterData: true });
  addEventListener("focusin", (e) => { if (e.target.tabIndex < 0 && !e.target.dataset.square) hear("→ " + (e.target.getAttribute("aria-label") || e.target.innerText)); });
  addEventListener("mousedown", (e) => { if (!e.target.closest("input")) e.preventDefault(); }, true);
`;
const lines: string[] = [];
const tell = (text: string) => lines.push(text);

/** Swipes from the place where the reading stands to the button that leads on. */
async function swipesTo(ears: Ears, name: RegExp) {
  const all = await ears.all(), here = all.findIndex((s) => s.here), there = all.findIndex((s) => WHOLE.has(s.role) && name.test(s.name));
  return here < 0 || there < 0 ? Infinity : there - here;
}

/** Answers a task to its end. Every position on the way has to be heard whole. */
async function solve(ears: Ears, task: Task) {
  await ears.stands(task.fen);
  for (let stand = begin(task), over = false; !over;) {
    const said = task.kind === "pick" ? String(task.choices.findIndex((c) => !c.no)) : task.kind === "tap" ? way(task, stand)[0] : task.kind === "win" ? strongest(stand.fen)! : stand.rest[0];
    if (task.kind === "pick") await ears.press(new RegExp(`${task.choices[+said].say.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
    else if (task.kind === "tap") await ears.press(new RegExp(`^${said}, `));
    else await move(ears, said);
    const verdict = answer(task, stand, said);
    stand = verdict.then ?? verdict.stand;
    over = Boolean(verdict.done);
    await ears.stands(stand.fen);
    if (verdict.then) await ears.until("that it is my move again", async () => (await ears.all()).some((s) => /^[a-h][1-8], .*, hint|^Hint/.test(s.name) && !s.off));
  }
}
async function move(ears: Ears, uci: string) {
  await ears.press(new RegExp(`^${uci.slice(0, 2)}, `));
  await ears.find(new RegExp(`^${uci.slice(2, 4)}, .*possible (move|capture)`));
  await ears.press(new RegExp(`^${uci.slice(2, 4)}, `));
  if (uci[4]) await ears.press(new RegExp(`^${PIECE_NAMES[uci[4] as "q"]}$`, "i"));
}

const server = await serveOut();
const browser = await launch();
const began = Date.now();
const start = async (state: State) => {
  const page = await newPage(browser, state, { viewport: { width: 390, height: 844 } });
  await page.addInitScript(EARS);
  await reach(page, server.url, state);
  return listener(page);
};

/** One lesson from its first word to its place on the map. */
async function lesson(ears: Ears, id: string) {
  for (const [i, step] of lessonById(id)!.steps.entries()) {
    const at = `${id}, step ${i + 1}`;
    await ears.until(`the text of ${at}`, async () => (await ears.all()).some((s) => s.name === (step.kind === "talk" ? step.text : step.ask)));
    tell(`[${at}] ${(await ears.news()).join(" / ")}`);
    if (i) check(`${at}: the reading starts at what is new`, (await ears.all()).find((s) => s.here)?.name === (step.kind === "talk" ? step.title : step.ask), (await ears.all()).filter((s) => s.here));
    if (step.kind !== "talk" && step.kind !== "demo") {
      await solve(ears, step);
      await ears.find(/^Continue/);
      const news = await ears.news();
      tell(`   ${news.join(" / ")}`);
      check(`${at}: whoever answered hears why it was right`, !step.why || news.some((n) => n.includes(step.why!)), news);
    } else if (step.kind === "demo") {
      await ears.until("the end of the demonstration", async () => (await ears.all()).some((s) => s.name === step.note));
      tell(`   ${(await ears.news()).join(" / ")}`);
    }
    const far = await swipesTo(ears, /^Continue/);
    check(`${at}: the way on is close to where the reading stands`, far <= 8, `${far} swipes`);
    await ears.press(/^Continue/);
  }
}

const jobs: [string, () => Promise<void>][] = [
  ["a first visit, a lesson and a first puzzle", async () => {
    const ears = await start({ name: "first", path: "/", firstLaunch: true });
    await ears.until("the welcome", async () => (await ears.all()).length > 2);
    tell(`[first visit] ${(await ears.all()).map((s) => s.name).join(" / ")}`);
    await ears.press(/^Skip/);
    await ears.press(/first lesson|How the pieces move/);
    await lesson(ears, "how-pieces-move");
    await ears.find("Your first puzzle");
    tell(`[the camp] ${(await ears.news()).join(" / ")}`);
    check("the end of a lesson: the way on is close", (await swipesTo(ears, /^Your first puzzle/)) <= 8, await swipesTo(ears, /^Your first puzzle/));
    await ears.press("Your first puzzle");
    const [puzzle] = climbSet((await book).puzzles, 400, {});
    await ears.stands(puzzle.fen);
    tell(`[first puzzle] ${(await ears.all()).filter((s) => !/^[a-h][1-8], /.test(s.name)).map((s) => s.name).join(" / ")}`);
    await solve(ears, { kind: "move", ask: "", fen: puzzle.fen, line: puzzle.line });
    await ears.find("Next puzzle");
    const news = await ears.news();
    tell(`   ${news.join(" / ")}`);
    check("a solved puzzle says so, and why", news.some((n) => /^(→ )?Solved.{20}/.test(n)), news);
    check("a solved puzzle: the way on is close", (await swipesTo(ears, /^Next puzzle/)) <= 6, await swipesTo(ears, /^Next puzzle/));
    await ears.page.close();
  }],
  ["a lesson with squares to tap, a question and a demonstration", async () => {
    const ears = await start({ name: "second", path: "/academy/coordinates/" });
    await lesson(ears, "coordinates");
    await ears.page.close();
  }],
  ["an ending against the computer", async () => {
    const ears = await start(lessonAt("t3-queen-mate", 0));
    await lesson(ears, "t3-queen-mate");
    await ears.page.close();
  }],
  ["a match", async () => {
    const ears = await start({ name: "match", path: "/play/" });
    await ears.press(/^Pip the Pawn/);
    await ears.press(/^Play Pip/);
    const told: string[] = [];
    let moves = 0, warned = false;
    for (; moves < 80; moves++) {
      const turn = await ears.until("whose move it is, or how it ended", async () => {
        const all = await ears.all();
        return all.find((s) => s.name === "Continue" || s.name === "Play on") ?? all.find((s) => s.name === "Your move" || s.name === "You are in check");
      }, 15_000);
      told.push(...(await ears.news()));
      if (turn.name === "Continue") break;
      if (turn.name === "Play on") { // Bea doubts a move that the search below found good
        await ears.press("Play on");
        await ears.until("the end of the warning", async () => !(await ears.all()).some((s) => s.name === "Play on"));
        moves--;
        continue;
      }
      const fen = `${await ears.position()} w - - 0 1`;
      const slip = !warned && new Chess(fen).moves({ verbose: true }).find((m) => m.piece === "q" && warning(fen, m.lan))?.lan;
      if (slip) {
        warned = true;
        await move(ears, slip);
        await ears.find("Take it back");
        const news = await ears.news();
        tell(`[a warning] ${news.join(" / ")}`);
        check("a slip: Bea's warning is read out, and the answer to it is close", news.some((n) => /^Bea warns you ?: .{20}/.test(n)) && (await swipesTo(ears, /^Take it back/)) <= 4, [news, await swipesTo(ears, /^Take it back/)]);
        await ears.press("Take it back");
        await ears.stands(fen);
        moves--;
        continue;
      }
      await move(ears, searchBestMove(fen, { maxDepth: 3, nodeBudget: 60_000 })!.uci);
      await ears.until("my own move", async () => (await ears.position()) !== placed(fen));
    }
    tell(`[match, ${moves} moves] ${told.join(" / ")}`);
    const end = (await ears.all()).map((s) => s.name);
    tell(`[its end] ${end.join(" / ")}`);
    check("a whole match is won by names alone", moves < 80 && end.includes("You won"), end);
    check("Bea had something to warn of", warned);
    check("every answer of the rival is announced", told.filter((n) => /^Black /.test(n)).length === moves - 1, [moves, told]);
    check("the end of a match: the way on is close", (await swipesTo(ears, /^Continue/)) <= 6, await swipesTo(ears, /^Continue/));
    await ears.press("Continue");
    await ears.find(/look through|Look through/);
    check("the result is read from its start", (await ears.all()).some((s) => s.here), await ears.news());
    tell(`[result] ${(await ears.all()).map((s) => s.name).join(" / ")}`);
    await ears.page.close();
  }],
];

/** Every state of the audit that ends in a window: the focus is inside, stays inside, and isn't lost afterwards. */
async function windows(state: State) {
  const page = await newPage(browser, state, { viewport: { width: 390, height: 844 } });
  await page.addInitScript(EARS);
  await page.addInitScript(() => {
    const open = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () { (window as unknown as { from: Element | null }).from = document.activeElement; open.call(this); };
  });
  try {
    await reach(page, server.url, state);
    const box = page.locator("dialog[open], [role=dialog]").last();
    if (!(await box.count())) return;
    await box.evaluate((d) => { d.id = "this-one"; });
    const label = await box.getAttribute("aria-label"), name = `${state.name}, "${label}"`;
    const inside = () => box.evaluate((d) => d.contains(document.activeElement));
    const at = () => page.evaluate(() => { const el = document.activeElement!; return el === document.body ? "nowhere" : `${el.tagName.toLowerCase()} ${el.getAttribute("aria-label") ?? (el as HTMLElement).innerText.slice(0, 60)}`; });
    check(`${name}: the reading starts inside`, await inside(), await at());
    const out: string[] = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      const now = await at();
      if (now !== "nowhere" && !(await inside())) out.push(now); // "nowhere" is the browser's own frame
    }
    check(`${name}: Tab stays inside`, !out.length, out);
    const behind = await (await listener(page)).all();
    check(`${name}: what lies behind is hushed`, !behind.some((s) => /^(Home|Academy|Profile)$/.test(s.name) || /^[a-h][1-8], /.test(s.name)), behind.map((s) => s.name).slice(0, 12));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    check(`${name}: Escape closes it`, !(await page.locator("dialog[open]#this-one, [role=dialog]#this-one").count()));
    const from = await page.evaluate(() => { const { from } = window as unknown as { from: Element | null }; return !from || from === document.body ? "gone" : !from.isConnected ? "gone" : from === document.activeElement ? "back" : "elsewhere"; });
    check(`${name}: the reading goes on where it was, or at the page`, (await at()) !== "nowhere" && from !== "elsewhere", [await at(), from]);
    tell(`[window] ${name}: afterwards at ${await at()}`);
  } catch (e) {
    check(`${state.name}: reached`, false, String(e).slice(0, 300));
  } finally {
    await page.context().close();
  }
}

await Promise.all(jobs.map(async ([name, job]) => {
  try { await job(); check(`${name}: to the end`, true); } catch (e) { check(`${name}: to the end`, false, String((e as Error).message ?? e).split("\n").slice(0, 3)); }
}));
const queue = [...STATES];
await Promise.all(Array.from({ length: 4 }, async () => { for (let s = queue.shift(); s; s = queue.shift()) await windows(s); }));
await browser.close();
server.close();
if (READ) console.log(`\nWhat was read out ("→" = the reading jumps there):\n\n${lines.join("\n")}\n`);
console.log(`${failed ? "FAILED" : "PASSED"}  ${passed} passed, ${failed} failed in ${Math.round((Date.now() - began) / 1000)} s`);
process.exit(failed ? 1 : 0);
