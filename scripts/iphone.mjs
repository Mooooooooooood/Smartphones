// Builds the app and plays it on Apple's Simulator: the smallest iPhone, the largest one, the folding one and an iPad. On the
// first two a puzzle and a match are also played with the network off.
// Needs macOS with Xcode, no Apple account. `npm run check:iphone` or `npm run check:iphone -- "smallest iPhone"`; pictures
// and messages land in iphone-output/.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "iphone-output", BUILD = "ios/DerivedData", PROJECT = ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-derivedDataPath", BUILD];
const get = (...cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
const show = (...cmd) => spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit" }).status === 0;
const began = Date.now(), clock = () => `${Math.round((Date.now() - began) / 1000)} s`;
const sim = (...args) => get("xcrun", "simctl", ...args);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const files = (dir) => readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f)));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
console.log(get("xcodebuild", "-version"));

// ---- Which devices ----
const sdk = get("xcrun", "--sdk", "iphonesimulator", "--show-sdk-version");
const runtimes = JSON.parse(sim("list", "-j", "runtimes")).runtimes.filter((r) => r.isAvailable && r.name.startsWith("iOS") && Number(r.version.split(".").slice(0, 2).join(".")) <= Number(sdk.split(".").slice(0, 2).join(".")));
/** Width and height in points. A folding phone names its screens in another way: it has no size here. */
const points = ({ bundlePath }) => {
  const read = (key) => Number(spawnSync("plutil", ["-extract", key, "raw", `${bundlePath}/Contents/Resources/profile.plist`], { encoding: "utf8" }).stdout);
  return ["Width", "Height"].map((side) => Math.round(read(`mainScreen${side}`) / read("mainScreenScale")) || 0);
};
// The newest system for every device: one that came with a single phone runs only that phone.
const newest = new Map(runtimes.flatMap((r) => r.supportedDeviceTypes.map((t) => [t.identifier, { ...t, runtime: r }])));
const types = [...newest.values()].map((t) => ({ ...t, size: points(t) })).sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1]);
console.log(`\nSDK ${sdk} runs:\n${types.map((t) => `  ${t.size.join("×").padEnd(10)} ${t.name}, ${t.runtime.name}`).join("\n")}`);
const phones = types.filter((t) => t.productFamily === "iPhone" && t.size[0]);
const all = {
  "smallest iPhone": phones[0],
  "largest iPhone": phones.at(-1),
  "folding iPhone": types.find((t) => t.productFamily === "iPhone" && !t.size[0]),
  iPad: types.filter((t) => t.productFamily === "iPad").at(-1),
};
const only = process.argv[2];
if (only && !all[only]) throw new Error(`There is no ${only} on this Mac.`);
const devices = Object.entries(all).filter(([role, type]) => type && (!only || role === only));

// ---- Build once ----
if (!show("bash", "-c", `set -o pipefail; xcodebuild build-for-testing ${PROJECT.join(" ")} -destination 'generic/platform=iOS Simulator' 2>&1 | tee ${OUT}/build.txt | grep -E ": (error|warning): |[*][*] .* [*][*]" | tail -40`)) {
  console.log(get("tail", "-60", `${OUT}/build.txt`));
  process.exit(1);
}
const app = files(`${BUILD}/Build/Products`).find((f) => f.endsWith("/App.app"));

/**
 * Nothing gets out of this Mac while `play` runs, except to where it already talks outside the Simulator: GitHub cancels
 * a job when it loses its machine for a minute or two. The test itself makes sure that the Simulator reaches nobody.
 */
function withoutNetwork(play) {
  const talks = get("sudo", "lsof", "-nP", "-iTCP", "-sTCP:ESTABLISHED").split("\n").map((l) => ({ pid: l.split(/\s+/)[1], to: l.match(/->\[?([\da-f.:]+?)\]?:\d+ /)?.[1] }));
  const kept = talks.filter(({ pid, to }) => to && !/^(127\.|::1|fe80)/.test(to) && !/CoreSimulator|simruntime/.test(spawnSync("ps", ["-o", "command=", "-p", pid], { encoding: "utf8" }).stdout)).map((t) => t.to);
  const github = ["broker", "run", "results-receiver", "pipelines"].flatMap((n) => get("dig", "+short", `${n}.actions.githubusercontent.com`).split("\n").filter((a) => /^[\d.]+$/.test(a)));
  const line = `{ ${[...new Set([...kept, ...github])].join(" ")} }`;
  console.log(`Still open: ${line}`);
  writeFileSync(`${OUT}/block.conf`, `set skip on lo0
pass quick proto tcp from any to ${line} no state
pass quick proto tcp from ${line} to any no state
pass quick proto { tcp udp } from any to any port 53 no state
pass quick proto { tcp udp } from any port 53 to any no state
block return quick proto { tcp udp } all
`);
  show("sudo", "pfctl", "-q", "-E", "-f", `${OUT}/block.conf`);
  try {
    const reached = spawnSync("curl", ["-sS", "-m", "5", "https://example.com"]).status === 0;
    console.log(reached ? "The network is still there: this run proves nothing about offline use." : "The network is off.");
    return play() && !reached;
  } finally {
    show("sudo", "pfctl", "-q", "-d");
  }
}

/** Gathering evidence must not end the run. */
const attempt = (what, job) => { try { return job(); } catch (e) { console.log(`Not done: ${what}. ${String(e.stderr || e.message).trim().split("\n")[0]}`); } };

let failed = 0;
for (const [role, type] of devices) {
  const name = type.name.replace(/[^\w]+/g, "-").replace(/-$/, "").toLowerCase();
  console.log(`\n=== ${type.name}, ${type.size.join(" × ")} points, after ${clock()} ===`);
  const id = sim("create", name, type.identifier, type.runtime.identifier);
  sim("boot", id);
  sim("bootstatus", id, "-b");
  sim("status_bar", id, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4");
  mkdirSync(`${OUT}/${name}`);
  console.log(`started after ${clock()}`);
  const play = (test) => {
    const result = `${OUT}/${name}-${test}.xcresult`;
    const good = show("bash", "-c", `set -o pipefail; xcodebuild test-without-building ${PROJECT.join(" ")} -destination id=${id} -only-testing:Tests/PlayTests/${test} -resultBundlePath ${result} -test-timeouts-enabled YES -maximum-test-execution-time-allowance ${test === "testOffline" ? 240 : 400} 2>&1 | tee ${OUT}/${name}-${test}.txt | grep -E "error:|Test Case|Executed|AUDIT|TEST" | grep -v "^ *t = "`);
    console.log(`${test} on ${type.name}: ${good ? "passed" : "FAILED"}, after ${clock()}`);
    return good;
  };
  // The smallest one opens the app for the very first time without a network.
  const tests = { "smallest iPhone": ["testOffline", "testFirstVisit"], "largest iPhone": ["testFirstVisit", "testOffline"] }[role] ?? ["testFirstVisit"];
  if (!tests.map((test) => (test === "testOffline" ? withoutNetwork(() => play(test)) : play(test))).every(Boolean)) failed++;

  // Pictures by their own names, and whatever the page wrote to its console.
  for (const test of tests) {
    const result = `${OUT}/${name}-${test}.xcresult`, to = `${OUT}/${name}/${test}`;
    attempt("pictures", () => {
      get("xcrun", "xcresulttool", "export", "attachments", "--path", result, "--output-path", to);
      for (const { attachments } of JSON.parse(readFileSync(`${to}/manifest.json`, "utf8"))) for (const a of attachments) renameSync(`${to}/${a.exportedFileName}`, `${OUT}/${name}/${a.suggestedHumanReadableName.replace(/_\d+_[\w-]+(?=\.\w+$)/, "")}`);
    });
    attempt("the app's log", () => {
      get("xcrun", "xcresulttool", "export", "diagnostics", "--path", result, "--output-path", `${to}/log`);
      const said = files(`${to}/log`).filter((f) => /StandardOutput/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n").split("\n").filter((l) => l.includes("⚡️"));
      console.log(`The app's own log in ${test}, ${said.length} lines:\n${[...new Set(said)].slice(0, 40).join("\n")}`);
    });
  }

  // The first seconds after a tap on the icon, one picture after the other.
  if (role === "smallest iPhone") attempt("pictures of the start", () => {
    spawnSync("xcrun", ["simctl", "terminate", id, "app.pawnquest"]); // says no when it isn't running
    sim("launch", id, "app.pawnquest");
    for (let n = 0, from = Date.now(); n < 10; n++) { sim("io", id, "screenshot", `${OUT}/${name}/start-${n}-${Date.now() - from}ms.png`); wait(100); }
    sim("ui", id, "content_size", "accessibility-extra-extra-extra-large");
    sim("terminate", id, "app.pawnquest");
    sim("launch", id, "app.pawnquest");
    wait(4000);
    sim("io", id, "screenshot", `${OUT}/${name}/largest-text.png`);
  });
  sim("shutdown", id);
  sim("delete", id);
}
console.log(`\n${app}\n${devices.length - failed} of ${devices.length} devices passed`);
process.exit(failed ? 1 : 0);
