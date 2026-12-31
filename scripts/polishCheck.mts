/**
 * Sprint 15 polish checks — pure logic for the sound + haptics services.
 * Run: npx tsx scripts/polishCheck.mts
 */
import { SFX_NOTES, isSoundOn, getVolume, type Sfx } from "../src/lib/sound.ts";
import { beats, HAPTIC_PATTERNS, isHapticsOn, hapticsSupported } from "../src/lib/haptics.ts";

let pass = 0;
let fail = 0;
function ok(name: string, cond: boolean) {
  if (cond) pass++;
  else {
    fail++;
    console.error("✗", name);
  }
}

// ---- Sound ----
const sfx: Sfx[] = ["tap", "move", "capture", "check", "mate", "crown", "correct", "wrong", "coin", "chest", "token", "click", "pawn", "knight", "rook", "queen", "streak", "level", "win", "lose", "draw"];
ok("SFX_NOTES has all twenty-one moments", Object.keys(SFX_NOTES).sort().join() === [...sfx].sort().join() && sfx.every((s) => Array.isArray(SFX_NOTES[s]) && SFX_NOTES[s].length > 0));
ok(
  "every SFX note has a positive freq + dur and an oscillator type",
  sfx.every((s) => SFX_NOTES[s].every((n) => n.freq > 0 && n.dur > 0 && typeof n.type === "string")),
);
const moments: Sfx[] = ["capture", "check", "mate", "level", "streak"];
const capsules: Sfx[] = ["pawn", "knight", "rook", "queen"];
const own = (table: Record<Sfx, unknown>, of = moments) => new Set(of.map((m) => JSON.stringify(table[m]))).size === of.length;
ok("capture, check, checkmate, level-up and streak each sound and feel different", own(SFX_NOTES) && own(HAPTIC_PATTERNS));
ok("so do the capsules of the four pieces", own(SFX_NOTES, capsules) && own(HAPTIC_PATTERNS, capsules));
ok("sound is ON by default (no localStorage)", isSoundOn() === true);
ok("default volume is audible (0.4, not 0)", getVolume() === 0.4);

// ---- Haptics ----
ok("every moment has a vibration of its own kind", sfx.every((e) => HAPTIC_PATTERNS[e] !== undefined));
ok(
  "haptic patterns are a number or an array of numbers",
  sfx.every((e) => {
    const p = HAPTIC_PATTERNS[e];
    return typeof p === "number" || (Array.isArray(p) && p.every((n) => typeof n === "number"));
  }),
);
ok("an iPhone gets the same rhythm: the weight follows the length, the start what came before", JSON.stringify([beats(8), beats([12, 40, 30])]) === '[[["Light",0]],[["Medium",0],["Heavy",52]]]');
ok("the five big moments feel different on an iPhone too", own(Object.fromEntries(sfx.map((e) => [e, beats(HAPTIC_PATTERNS[e])])) as Record<Sfx, unknown>));
ok("haptics ON by default (no localStorage)", isHapticsOn() === true);
ok("haptics unsupported in node (no navigator.vibrate)", hapticsSupported() === false);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
console.log("✓ All polish checks passed");
