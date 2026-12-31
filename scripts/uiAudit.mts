/**
 * Opens every screen and key state of the exported app at phone and iPad widths and reports what a
 * player would trip over: no next step or several at once, a screen without a title of its own, console errors, requests that leave the device, sideways scrolling, cut-off
 * or overlapping text, small text, small tap targets, low contrast, controls without a name, pictures
 * that stick out of their buttons, boards that don't fit on the screen, windows whose end is out of reach, pieces in front of words, words that touch,
 * rays in front of what has just been won, a keyboard's frame that no key asked for and landscapes that stop before the page does.
 *
 *   npx tsx scripts/uiAudit.mts                         every state, summary per state
 *   npx tsx scripts/uiAudit.mts --only home,puzzle      some states
 *   npx tsx scripts/uiAudit.mts --shots <folder>        also one image per state, all widths side by side
 *   npx tsx scripts/uiAudit.mts --list                  every problem instead of examples
 *   npx tsx scripts/uiAudit.mts --text 200              with the phone's text size set to 200 %
 *   npx tsx scripts/uiAudit.mts --plain                 with the plain letters of the settings instead of the pixel ones
 *   npx tsx scripts/uiAudit.mts --dense --text 133      three dots to a point, as on most iPhones: there the pixel letters have steps in between
 *   npx tsx scripts/uiAudit.mts --max <n>               pass with up to n known problems; raise it only when states are added
 *
 * Needs an export first (`npm run build:static`). Exits 1 when it finds a problem.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { launch, serveOut } from "./browser.mts";
import { STATES, newPage, reach, type State } from "./uiStates.mts";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : (process.argv[i + 1] ?? "");
};
const only = arg("only")?.split(",");
const shots = arg("shots");
const listAll = process.argv.includes("--list");
const max = Number(arg("max") ?? 0);
const textSize = Number(arg("text") ?? 100);
const letters = process.argv.includes("--plain") ? "plain" : undefined;
const dots = process.argv.includes("--dense") ? 3 : shots ? 2 : 1;

export const MIN_TEXT = 11; // Apple's minimum for iOS and iPadOS text, in points
const MIN_TAP = 44;

// With the strips that the clock and the home indicator take. Names don't depend on the width: checked at one, by day and by night.
const VIEWS = [
  { name: "320", width: 320, height: 568, safe: { top: 20, bottom: 0 } },
  { name: "SE", width: 375, height: 667, safe: { top: 20, bottom: 0 }, quiet: true }, // the smallest iPhone with iOS 16; measured, not in the pictures
  { name: "390", width: 390, height: 844, safe: { top: 47, bottom: 34 }, names: true },
  { name: "430", width: 430, height: 932, safe: { top: 59, bottom: 34 } },
  // The folding iPhone. Closed, it has its clock and its camera at the side: 84 points, measured in the Simulator. The edges of the opened one are still a guess.
  { name: "Duo", width: 466, height: 678, safe: { top: 0, right: 84, bottom: 34 }, quiet: true },
  { name: "Duo open", width: 669, height: 951, safe: { top: 24, bottom: 20 }, quiet: true },
  { name: "iPad 820", width: 820, height: 1180, safe: { top: 24, bottom: 20 } },
  { name: "iPad 1180", width: 1180, height: 820, safe: { top: 24, bottom: 20 } },
  { name: "iPad 13", width: 1032, height: 1376, safe: { top: 32, bottom: 20 } },
  { name: "iPad 13 wide", width: 1376, height: 1032, safe: { top: 32, bottom: 20 } },
  { name: "390 night", width: 390, height: 844, safe: { top: 47, bottom: 34 }, names: true, night: true, quiet: true },
  // What Safari's bars leave of the smallest iPhone, for the first screen. Board pages may be longer than that and scroll. Stays the last one: the results of a state are counted by view.
  { name: "SE in Safari", width: 375, height: 547, safe: { top: 0, bottom: 0 }, quiet: true, only: /^(welcome|home)/ },
];
const TABS = 6; // pages open at once

interface Problem { kind: string; what: string; detail: string }

/** Runs in the page. Everything visible is measured, the board's own squares are counted apart. */
function inspect({ minText, minTap, end }: { minText: number; minTap: number; end: boolean }) {
  const problems: Problem[] = document.getAnimations().map((a) => ({ kind: "moves with Reduce Motion", what: (a as CSSAnimation).animationName ?? a.id, detail: "" }));
  const width = document.documentElement.clientWidth;
  const root = [...document.querySelectorAll('dialog[open], [role="dialog"]')].at(-1) ?? document.body;
  const label = (el: Element) =>
    (el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.getAttribute("placeholder") || el.tagName)
      .trim().replace(/\s+/g, " ").slice(0, 44);
  const seen = (el: Element) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const add = (kind: string, el: Element, detail: string) => problems.push({ kind, what: label(el), detail });

  /** The part of a box that is left after every clipping ancestor, and whether one of them scrolls. */
  const shown = (el: Element, r: DOMRect) => {
    let [left, top, right, bottom] = [r.left, r.top, r.right, r.bottom];
    let scrolls = false;
    for (let p: Element | null = el; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const b = p.getBoundingClientRect();
        if (/auto|scroll/.test(s.overflowX + s.overflowY)) scrolls = true;
        left = Math.max(left, b.left); right = Math.min(right, b.right);
        top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
      }
      if (s.position === "fixed") break;
    }
    return { left, top, right, bottom, empty: right - left < 1 || bottom - top < 1, scrolls };
  };

  if (document.documentElement.scrollWidth > width + 1)
    problems.push({ kind: "sideways scroll", what: location.pathname, detail: `${document.documentElement.scrollWidth} > ${width}` });
  const app = document.getElementById("app"), edges = getComputedStyle(document.body);
  const room = width - parseFloat(edges.paddingLeft) - parseFloat(edges.paddingRight);
  if (app && app.offsetWidth < room) problems.push({ kind: "stripes beside the app", what: location.pathname, detail: `${app.offsetWidth} of ${room}` });

  // Text
  const texts: { el: Element; node: Text; r: DOMRect; box: ReturnType<typeof shown>; text: string }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const el = node.parentElement!;
    if (!node.data.trim() || !seen(el) || el.closest("script,style,noscript,.sr-only,.skip-link")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    const box = shown(el, r);
    if (r.width < 1 || box.empty || (box.right - box.left < 1.5 && box.bottom - box.top < 1.5)) continue; // one pixel is what a word gets that only VoiceOver reads
    const decorative = el.closest('[aria-hidden="true"]') && !/[\p{L}\p{N}]/u.test(node.data);
    if (decorative) continue;
    texts.push({ el, node, r, box, text: node.data.trim() });
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < minText - 0.01) add("small text", el, `${size.toFixed(1)} px`);
    if (!box.scrolls && (r.left < box.left - 1.5 || r.right > box.right + 1.5 || r.top < box.top - 3 || r.bottom > box.bottom + 3))
      add("cut-off text", el, `text ${Math.round(r.width)}×${Math.round(r.height)}, shown ${Math.round(box.right - box.left)}×${Math.round(box.bottom - box.top)}`);
    else if (!box.scrolls && (r.right > width + 1 || r.left < -1)) add("cut-off text", el, "past the screen edge");
    const home = el.closest(".scroll-x") ? null : el.closest("button,.btn,.box,.note,.caption");
    if (home && root.contains(home)) {
      const h = home.getBoundingClientRect(), out = Math.round(Math.max(h.left - r.left, r.right - h.right, r.bottom - h.bottom - 2));
      if (out > 1) add("text sticks out of its box", el, `${out} px`);
    }
  }
  // A game isn't a web page: a long press selects no words, and the phone doesn't zoom in on a field to type in.
  const loose = texts.find(({ el }) => getComputedStyle(el).userSelect !== "none" && !el.closest(".select-text"));
  if (loose) add("a long press selects it", loose.el, "");
  for (const el of root.querySelectorAll("input:not([type=range],[type=file])")) if (parseFloat(getComputedStyle(el).fontSize) < 16) add("the phone zooms in on it", el, getComputedStyle(el).fontSize);
  // Whoever speaks above the board shows a face, not only a hat. It ends 38 art pixels below the top of the figure.
  const who = document.querySelector(".stage-who"), figure = who?.querySelector(".figure");
  if (who && figure) {
    const hidden = figure.getBoundingClientRect().top + 38 * parseFloat(getComputedStyle(who).getPropertyValue("--px")) - who.getBoundingClientRect().bottom;
    if (hidden > 2) add("a hat without a face", figure, `${Math.round(hidden)} px of the face are hidden`);
  }
  // VoiceOver reads each text on its own, and a lone number says nothing.
  for (const el of new Set(texts.map((t) => t.el))) {
    const own = [...el.childNodes].map((n) => (n.nodeType === 3 ? (n as Text).data : "")).join("").trim();
    if (/^[\d\s+%(),./:…-]+$/.test(own) && !el.closest('a,button,label,[role="img"],[aria-hidden="true"]')) add("number without a word", el, own);
  }
  // What scrolls away under a bar that stays in place is no overlap, unless the page ends there.
  const stays = (el: Element) => { for (let p: Element | null = el; p && p !== root; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true; return false; };
  const passing = (a: Element, b: Element) => !end && stays(a) !== stays(b);
  /** Nothing foreign lies on it. Its own button may: the touch area of one covers all of its text. */
  const bare = ({ el, r }: (typeof texts)[number]) => {
    const [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2], over = x >= 0 ? document.elementFromPoint(x, y) : null;
    return Boolean(over && (el.contains(over) || over.contains(el)));
  };
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const [a, b] = [texts[i], texts[j]];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 3 && (bare(a) || bare(b)) && !passing(a.el, b.el)) add("overlapping text", a.el, `with "${label(b.el)}"`);
    }

  /** Each line of it, without the spaces at its ends. */
  const linesOf = ({ node }: (typeof texts)[number]) => {
    const range = document.createRange();
    range.setStart(node, node.data.length - node.data.trimStart().length);
    range.setEnd(node, node.data.trimEnd().length);
    return [...range.getClientRects()];
  };
  // A king is taller than his square. His crown may stand in front of the bubble, but not in front of its words.
  const touchable = document.head.appendChild(document.createElement("style"));
  touchable.textContent = ".man, .man * { pointer-events: auto !important }";
  for (const piece of root.querySelectorAll(".man .sprite")) {
    const p = piece.getBoundingClientRect();
    for (const t of texts) if (!t.el.closest(".board")) for (const line of linesOf(t)) {
      const [left, top, right, bottom] = [Math.max(p.left, line.left), Math.max(p.top, line.top), Math.min(p.right, line.right), Math.min(p.bottom, line.bottom)];
      if (right - left > 2 && bottom - top > 1 && piece.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))) add("a piece in front of words", t.el, `${Math.round(bottom - top)} px`);
    }
  }
  touchable.remove();
  // What has just been won stands in front of its rays.
  for (const rays of root.querySelectorAll(".rays")) {
    const prize = rays.parentElement!.querySelector(".arrive")!, p = prize.getBoundingClientRect();
    const stack = document.elementsFromPoint((p.left + p.right) / 2, (p.top + p.bottom) / 2), at = stack.indexOf(rays);
    if (at >= 0 && !stack.slice(0, at).some((el) => prize.contains(el))) add("rays in front of the prize", prize, "");
  }
  // Two texts side by side that aren't one sentence need a gap, or they read as one word.
  const block = (el: Element): Element => (getComputedStyle(el).display === "inline" && el.parentElement ? block(el.parentElement) : el), frame = (el: Element) => el.closest("a,button,.btn,.box,.note,.caption");
  for (const a of texts) for (const b of texts) {
    if (a.r.left > b.r.left || a === b || frame(a.el) !== frame(b.el) || block(a.el) === block(b.el)) continue;
    const gap = Math.min(...linesOf(a).flatMap((x) => linesOf(b).filter((y) => Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > x.height / 2 && y.right > x.right).map((y) => y.left - x.right)));
    if (gap < 4) add("words touch", a.el, `"${label(b.el)}", ${Math.round(gap)} px`);
  }

  // A landscape may dissolve where the page is longer than it, but it never stops like a sheet of paper.
  for (const view of document.querySelectorAll(".talk-figures > .scenery, .stage-view, .home-shore")) {
    if (view.querySelector(".nightfall")) continue;
    const page = view.closest("dialog, .talk, .stage")?.getBoundingClientRect().bottom ?? document.querySelector(".tabbar")!.getBoundingClientRect().top;
    const early = page - (view.lastElementChild ?? view).getBoundingClientRect().bottom;
    if (early > 1) add("the landscape stops", view, `${Math.round(early)} px too early`);
  }

  // The phone writes its clock over the top of the page, always in white, and what is scrolled there lies under a dark strip. On the folding one it stands at the side, where nothing is scrolled away.
  const inset = document.body.appendChild(document.createElement("i"));
  inset.style.cssText = "position:absolute;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)";
  const [clock, right, left] = (["paddingTop", "paddingRight", "paddingLeft"] as const).map((side) => parseFloat(getComputedStyle(inset)[side]));
  inset.remove();
  // On a page that fills the screen the landscape does so from side to side.
  for (const view of document.querySelectorAll(".page-fill > .scenery")) {
    const bare = document.documentElement.clientWidth - left - right - view.getBoundingClientRect().width;
    if (bare > 33) add("the landscape stops", view, `${Math.round(bare)} px too narrow`);
  }
  // The frame is for keys, and nobody has pressed one.
  for (const el of document.querySelectorAll(":focus-visible:not(input)")) if (parseFloat(getComputedStyle(el).outlineWidth) > 0) add("a frame without a key", el, "");
  const scrolled = scrollY > 0 || [...document.querySelectorAll("dialog[open]")].some((d) => d.scrollTop > 0);
  const aside = (r: { left: number; right: number }) => Math.max(left - r.left, r.right - (document.documentElement.clientWidth - right));
  for (const { el, r, box } of texts) if (Math.max(scrolled ? 0 : clock - r.top, aside(box)) > 0.5) add("under the phone's clock", el, `${Math.round(Math.max(clock - r.top, aside(box)))} px`);

  // Controls
  const controls = [...root.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=switch],[role=tab],[role=slider]")]
    .filter((el) => seen(el) && !el.matches(":disabled,[aria-disabled=true],.skip-link,[type=file]") && !el.closest("[data-square]") && !el.querySelector("[data-square]"))
    .filter((el) => !shown(el.parentElement!, el.getBoundingClientRect()).empty)
    .filter((el) => { const r = el.getBoundingClientRect(); return r.height > 160 || (r.top >= (scrolled ? clock + 4 : 0) - 0.5 && r.bottom <= innerHeight - (end ? 0 : 4) + 0.5); }); // the rest is looked at when all of it is on screen, with the frame of up to 4 points that lies around the box
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    let [w, h] = [r.width, r.height];
    const [x, y, part] = [r.left + w / 2, r.top + h / 2, shown(el.parentElement!, r)];
    // In a row that moves sideways the last one is cut in half, and the middle of a tall one can be scrolled away.
    const over = x > part.left && x < part.right && y > (scrolled ? clock : 0) ? document.elementFromPoint(x, y) : null;
    if (over && !el.contains(over) && !over.closest("label")?.contains(el) && !passing(el, over)) add("a tap doesn't reach it", el, `under ${over.tagName.toLowerCase()}.${String(over.getAttribute("class")).split(" ")[0]}`);
    if (w < minTap - 0.5 || h < minTap - 0.5) {
      // The touch area can be larger than the box (a pseudo-element): walk outwards until something else is hit.
      const [cx, cy] = [r.left + w / 2, r.top + h / 2];
      const mine = (x: number, y: number) => {
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit && (el === hit || el.contains(hit)));
      };
      const reach = (dx: number, dy: number) => { let n = 0; while (n < minTap && mine(cx + dx * (n + 1), cy + dy * (n + 1))) n++; return n; };
      if (mine(cx, cy)) { w = Math.max(w, reach(-1, 0) + reach(1, 0) + 1); h = Math.max(h, reach(0, -1) + reach(0, 1) + 1); }
    }
    if (w < minTap - 0.5 || h < minTap - 0.5) add("small tap target", el, `${Math.round(w)}×${Math.round(h)}`);
    if ((left || right) && r.width < innerWidth && aside(shown(el, r)) > 0.5) add("under the phone's clock", el, `${Math.round(aside(shown(el, r)))} px`);
  }
  // The map is left out: there a name stands beside its own building and may touch the grass of the next.
  const all = [...root.querySelectorAll("a[href],button,input:not([type=hidden],[type=file]),select,textarea")].filter((el) => seen(el) && !el.closest("[data-square],.stop,.skip-link"));
  for (const t of texts) for (const el of all) {
    if (el.contains(t.el) || t.el.contains(el) || !bare(t) || passing(t.el, el)) continue;
    const c = el.getBoundingClientRect();
    if (Math.min(t.r.right, c.right) - Math.max(t.r.left, c.left) > 2 && Math.min(t.r.bottom, c.bottom) - Math.max(t.r.top, c.top) > 3) add("text lies on a control", t.el, `on "${label(el)}"`);
  }
  for (const el of controls) {
    if (el.matches(".stop")) continue; // on the map everything stands on its stone
    const r = el.getBoundingClientRect();
    for (const picture of el.querySelectorAll(".sprite")) {
      const p = shown(picture, picture.getBoundingClientRect());
      const out = Math.max(r.left - p.left, p.right - r.right, r.top - p.top, p.bottom - r.bottom);
      if (seen(picture) && !p.empty && out > 5) add("picture sticks out", el, `${Math.round(out)} px`); // up to 5 px of a picture's box are empty
    }
  }
  for (let i = 0; i < controls.length; i++)
    for (let j = i + 1; j < controls.length; j++) {
      const [a, b] = [controls[i], controls[j]];
      if (a.contains(b) || b.contains(a)) continue;
      const [ra, rb] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 2 && h > 2 && !passing(a, b)) add("overlapping controls", a, `with "${label(b)}"`);
    }

  const square = document.querySelector("[data-square]")?.getBoundingClientRect().width;
  // What lies under a bar that stays in place is read in the next part of the page.
  const covered = ({ el, r }: (typeof texts)[number]) => [[r.left + 2, r.top + 2], [(r.left + r.right) / 2, (r.top + r.bottom) / 2], [r.right - 2, r.bottom - 2]].some(([x, y]) => {
    const over = document.elementFromPoint(x, y);
    return Boolean(over && !el.contains(over) && !over.contains(el) && passing(el, over));
  });
  const runs = texts.filter((t) => !(scrolled && t.r.top < clock) && !covered(t)).map(({ el, r: { left, top, right, bottom } }) => {
    // Letters stand in a box that is a little higher than their line: what lies above the line is not behind them.
    const own = el.getBoundingClientRect();
    [top, bottom] = [Math.max(top, own.top), Math.min(bottom, own.bottom)];
    const s = getComputedStyle(el);
    let opacity = 1;
    for (let p: Element | null = el; p; p = p.parentElement) opacity *= Number(getComputedStyle(p).opacity);
    const px = parseFloat(s.fontSize);
    const rim = s.textShadow.match(/rgba?\([^)]*\)/g) ?? [];
    return {
      what: label(el), color: s.color, opacity, box: [left, top, right - left, bottom - top],
      rim: rim.length >= 8 ? rim[0] : null, // outlined all around: read against its outline
      need: px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5,
      skip: Boolean(el.closest(":disabled,[aria-disabled=true]")),
    };
  });
  if (clock) runs.push({ what: "the phone's clock", color: "#fff", opacity: 1, box: [0, 0, document.documentElement.clientWidth, clock], rim: null, need: 3, skip: false });
  return { problems, runs, square };
}

/** Runs in the page: one gold button in sight, or a board to play on. On the map it stands where the next lesson is. */
function lead({ way, sight }: { way?: string; sight: boolean }): Problem[] {
  // The title is what VoiceOver says when a new screen has come.
  if (location.pathname !== "/" && !document.title.endsWith("\u00b7 Pawnquest")) return [{ kind: "no title of its own", what: location.pathname, detail: document.title }];
  const root = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
  const gold = [...root.querySelectorAll(".btn-gold")].filter((el) => el.checkVisibility());
  if (gold.length > 1) return [{ kind: "several next steps", what: gold.map((el) => (el as HTMLElement).innerText).join(" + "), detail: "" }];
  if (way || !gold.length && document.querySelector(".board [data-square]")) return [];
  if (!gold.length) return [{ kind: "no next step", what: location.pathname, detail: "" }];
  const { bottom } = gold[0].getBoundingClientRect(), tabs = document.querySelector(".tabbar");
  const floor = root === document.body && tabs?.checkVisibility() ? tabs.getBoundingClientRect().top : innerHeight; // what lies under the tab bar is out of sight, too
  return sight && !gold[0].closest(".stop") && bottom > floor ? [{ kind: "next step out of sight", what: (gold[0] as HTMLElement).innerText, detail: `${Math.round(bottom - floor)} px too low` }] : [];
}

/** Runs in the page: compares each text colour with the pixels behind it (screenshot taken with the text hidden). */
async function contrast({ png, runs }: { png: string; runs: ReturnType<typeof inspect>["runs"] }) {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const canvas = new OffscreenCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const scale = image.width / document.documentElement.clientWidth;
  const probe = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
  const rgba = (css: string) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return probe.getImageData(0, 0, 1, 1).data; };
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const problems: Problem[] = [];
  for (const run of runs) {
    if (run.skip) continue;
    const [x, y, w, h] = run.box.map((v) => Math.round(v * scale));
    if (x < 0 || y < 0 || x + w > image.width || y + h > image.height || w < 1 || h < 1) continue;
    const data = run.rim ? rgba(run.rim) : ctx.getImageData(x, y, w, h).data;
    const c = rgba(run.color);
    const alpha = (c[3] / 255) * run.opacity;
    const ratios: number[] = [];
    for (let i = 0; i < data.length; i += 4 * Math.max(1, Math.floor(data.length / 4 / 400))) {
      const bg = [data[i], data[i + 1], data[i + 2]];
      const fg = bg.map((v, k) => v + (c[k] - v) * alpha);
      const [a, b] = [lum(fg), lum(bg)];
      ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    }
    const low = ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.1)];
    if (low < run.need - 0.05) problems.push({ kind: "low contrast", what: run.what, detail: `${low.toFixed(1)}:1, needs ${run.need}:1` });
  }
  return problems;
}

const HIDE_TEXT = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");

/** Resizes, and waits until the page has been drawn in its new size: the layouts depend on the height. */
async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.evaluate((size) => new Promise<void>((done) => {
    const look = () => requestAnimationFrame(() => (`${innerWidth}x${innerHeight}` === size ? requestAnimationFrame(() => done()) : look()));
    look();
  }), `${width}x${height}`);
}

const onStage = (page: Page) => page.evaluate(() => Boolean(document.querySelector(".stage")) && !document.querySelector("dialog[open]"));

async function audit(page: Page, names?: boolean): Promise<{ problems: Problem[]; square?: number; whole?: boolean }> {
  // Tall enough to hold the whole page; an iPad on its side only as tall as it is wide, because then it would stand up. The rest is scrolled into view.
  const view = page.viewportSize()!;
  const scroll = (to: number) => page.evaluate((to) => {
    const windows = [...document.querySelectorAll("dialog[open]")];
    const box = windows.find((d) => d.scrollHeight > d.clientHeight + 1) ?? document.scrollingElement!;
    box.scrollTo(0, to);
    return Math.max(document.documentElement.scrollHeight, ...windows.map((d) => innerHeight + d.scrollHeight - d.clientHeight));
  }, to);
  const need = await scroll(0);
  let tall = Math.max(view.height, Math.min(need, view.width > view.height ? view.width - 1 : 4000));
  const problems: Problem[] = await page.evaluate(() => [...document.querySelectorAll("dialog[open]")].filter((d) => d.scrollHeight > d.clientHeight + 1 && getComputedStyle(d).overflowY === "visible")
    .map((d) => ({ kind: "window can't be scrolled", what: d.getAttribute("aria-label") ?? "", detail: `${d.scrollHeight - d.clientHeight} px too long` })));
  if (textSize === 100 && view.width > 320 && need > view.height + 1 && (await onStage(page))) problems.push({ kind: "board doesn't fit on the screen", what: `${need - view.height} px too tall`, detail: "" });
  await resize(page, view.width, tall);
  // A landscape that fills the window, with more below it, would grow for ever: such a page is looked through at its own height.
  if ((await scroll(0)) > need + 1) await resize(page, view.width, (tall = view.height));
  let square: number | undefined;
  for (let y = 0, height = await scroll(0); ; y += tall - 160) {
    if (y) await scroll(y);
    const end = y + tall >= height;
    const look = () => page.evaluate(inspect, { minText: MIN_TEXT, minTap: MIN_TAP, end });
    const { runs, ...part } = await look();
    const pale = async (now: typeof runs) => {
      const style = await page.addStyleTag({ content: HIDE_TEXT });
      const png = (await page.screenshot({ scale: "css" })).toString("base64"); // one pixel for each point is enough, and nine times faster on a dense screen
      await style.evaluate((el) => (el as Element).remove());
      return page.evaluate(contrast, { png, runs: now });
    };
    // On a busy machine the picture can still show the window in its last size, or a review ends in between and the page is another one. What is really too pale is so the second time, too, measured from the start.
    let faint = await pale(runs);
    if (faint.length) {
      await page.waitForTimeout(500);
      faint = await pale((await look()).runs);
    }
    problems.push(...[...part.problems, ...faint].filter((p) => !problems.some((q) => q.kind === p.kind && q.what === p.what && q.detail === p.detail)));
    square = part.square;
    if (end) break;
  }
  await scroll(0);
  const whole = tall >= need;
  if (!names) return { problems, square, whole };
  await page.evaluate(axe);
  const violations = await page.evaluate(async () => {
    const result = await (window as never as { axe: { run: (c: Document, o: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      rules: { "color-contrast": { enabled: false }, "target-size": { enabled: false } }, // measured above, more strictly
    });
    return result.violations.flatMap((v) => v.nodes.map((n) => ({ kind: `axe: ${v.id}`, what: n.html.slice(0, 70), detail: "" })));
  });
  return { problems: [...problems, ...violations], square, whole };
}

interface Result { problems: Problem[]; square?: number; shot?: Buffer }

/** Reach the state once, then resize the window for each view: the layout is pure CSS. */
async function visit(browser: Browser, url: string, state: State): Promise<Result[]> {
  const page = await newPage(browser, state, { deviceScaleFactor: dots });
  const loading: Problem[] = [];
  page.on("console", (m) => { if (m.type() === "error" && !state.expect?.test(m.text())) loading.push({ kind: "console error", what: m.text().slice(0, 120), detail: "" }); });
  page.on("pageerror", (e) => loading.push({ kind: "console error", what: e.message.slice(0, 120), detail: "" }));
  page.on("request", (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) loading.push({ kind: "outside request", what: r.url().slice(0, 100), detail: "" }); });
  const results: Result[] = [];
  try {
    await reach(page, url, state);
    const cdp = await page.context().newCDPSession(page);
    for (const view of VIEWS.filter((v) => v.only?.test(state.name) ?? true)) {
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: view.safe });
      await resize(page, view.width, view.height);
      await page.evaluate(({ time, size, letters }) => {
        const html = document.documentElement;
        html.dataset.time = time;
        html.style.fontSize = size;
        if (letters) html.dataset.font = letters;
      }, { time: state.time ?? (view.night ? "night" : "day"), size: textSize === 100 ? "" : `${textSize}%`, letters });
      await page.waitForTimeout(200);
      const next = await page.evaluate(lead, { way: state.way, sight: textSize === 100 && view.width > 320 });
      const { whole, ...found } = await audit(page, view.names); // leaves the window as tall as the page, where that is possible
      found.problems.push(...next);
      const board = await onStage(page);
      if (board) await resize(page, view.width, view.height); // the landscape above a board grows with the window
      results.push({ ...found, shot: shots && !view.quiet ? await page.screenshot({ fullPage: board || (!whole && !(await page.locator(".tabbar").isVisible())) }) : undefined });
    }
  } catch (e) {
    loading.push({ kind: "could not reach", what: (e as Error).message.split("\n")[0].slice(0, 140), detail: "" });
  }
  (results[0] ??= { problems: [] }).problems.push(...loading);
  await page.context().close();
  return results;
}

const { url, close } = await serveOut();
const browser = await launch();
const states = STATES.filter((s) => !only || only.some((o) => s.name === o || s.name.startsWith(`${o}-`)));
const results: Result[][] = [];
const todo = [...states.keys()];
/** Once in some thousand views the browser never answered again. The state is then opened a second time, and the log says so. */
const inTime = (state: State) => {
  let late: NodeJS.Timeout;
  const limit = new Promise<undefined>((done) => { late = setTimeout(() => { console.log(`${state.name}: no answer for three minutes`); done(undefined); }, 180_000); });
  return Promise.race([visit(browser, url, state), limit]).finally(() => clearTimeout(late));
};
await Promise.all(Array.from({ length: TABS }, async () => {
  for (let i = todo.shift(); i !== undefined; i = todo.shift()) results[i] = (await inTime(states[i])) ?? (await inTime(states[i])) ?? [{ problems: [{ kind: "no answer", what: states[i].path, detail: "" }] }];
}));

if (shots) {
  mkdirSync(shots, { recursive: true });
  const page = await browser.newPage({ deviceScaleFactor: 1.5 });
  for (const [i, { name: state }] of states.entries()) {
    const columns = VIEWS.map((v, k) => ({ v, shot: results[i][k]?.shot })).filter((c) => c.shot);
    await page.setViewportSize({ width: 2300, height: 900 });
    await page.setContent(`<body style="margin:0;background:#fff;font:13px system-ui;width:max-content"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${columns
      .map(({ v, shot }) => `<figure style="margin:0"><figcaption style="padding-bottom:6px">${state} · ${v.name}</figcaption><img style="display:block;width:${Math.round(v.width * (v.width > 500 ? 0.6 : 0.8))}px" src="data:image/png;base64,${shot!.toString("base64")}"></figure>`)
      .join("")}</div></body>`);
    writeFileSync(join(shots, `${state}.jpg`), await page.locator("body").screenshot({ type: "jpeg", quality: 72 }));
  }
}
await browser.close();
close();

const totals: Record<string, number> = {};
console.log(`${states.length} states × ${VIEWS.length} views (${VIEWS.map((v) => v.name).join(", ")})${textSize === 100 ? "" : `, text at ${textSize} %`}${letters ? ", plain letters" : ""}${dots === 3 ? ", three dots to a point" : ""}\n`);
for (const [i, { name: state }] of states.entries()) {
  const kinds: Record<string, string[]> = {};
  for (const [k, view] of VIEWS.entries())
    for (const p of results[i][k]?.problems ?? []) {
      totals[p.kind] = (totals[p.kind] ?? 0) + 1;
      (kinds[p.kind] ??= []).push(`${view.name}: ${p.what}${p.detail ? ` (${p.detail})` : ""}`);
    }
  const squares = VIEWS.map((_, k) => results[i][k]?.square).filter(Boolean).map((s) => s!.toFixed(0));
  console.log(`${Object.keys(kinds).length ? "✗" : "✓"} ${state}${squares.length ? `  [board squares ${squares.join("/")} px]` : ""}`);
  for (const [kind, list] of Object.entries(kinds)) {
    console.log(`    ${kind}: ${list.length}`);
    for (const line of listAll ? list : list.slice(0, 2)) console.log(`      ${line}`);
  }
}
const sum = Object.values(totals).reduce((a, b) => a + b, 0);
console.log(`\n${sum > max ? "FAIL" : "PASS"}  ${sum} problems${max ? ` (known until now: ${max})` : ""}${sum ? ": " + Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ") : ""}`);
process.exit(sum > max ? 1 : 0);
