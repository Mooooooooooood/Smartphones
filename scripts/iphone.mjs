// Builds the app and plays it on Apple's Simulator: the smallest iPhone, the largest ones and an iPad. On two of them the
// match is played with the network off.
// Needs macOS with Xcode, no Apple account. `npm run check:iphone`; pictures and messages land in iphone-output/.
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
const runtime = runtimes.at(-1);
/** Width and height in points. A folding phone names its screens in another way: it has no size here. */
const points = ({ bundlePath }) => {
  const read = (key) => Number(spawnSync("plutil", ["-extract", key, "raw", `${bundlePath}/Contents/Resources/profile.plist`], { encoding: "utf8" }).stdout);
  return ["Width", "Height"].map((side) => Math.round(read(`mainScreen${side}`) / read("mainScreenScale")) || 0);
};
const types = runtime.supportedDeviceTypes.map((t) => ({ ...t, size: points(t) })).sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1]);
console.log(`\nSDK ${sdk}, ${runtime.name} runs on:\n${types.map((t) => `  ${t.size.join("×").padEnd(10)} ${t.name}`).join("\n")}`);
const phones = types.filter((t) => t.productFamily === "iPhone" && t.size[0]);
const devices = [phones[0], phones.at(-1), types.find((t) => t.productFamily === "iPhone" && !t.size[0]), types.filter((t) => t.productFamily === "iPad").at(-1)].filter(Boolean);

// ---- Build once ----
if (!show("bash", "-c", `set -o pipefail; xcodebuild build-for-testing ${PROJECT.join(" ")} -destination 'generic/platform=iOS Simulator' 2>&1 | tee ${OUT}/build.txt | grep -E "error|warning: .*(Info.plist|deprecated)|BUILD|SUCCEEDED|FAILED" | tail -40`)) {
  console.log(get("tail", "-60", `${OUT}/build.txt`));
  process.exit(1);
}
const app = files(`${BUILD}/Build/Products`).find((f) => f.endsWith("/App.app"));

/** Everything but this machine's own talk is refused while `play` runs. Never for long: GitHub cancels a job after about five minutes without a sign of life. */
function withoutNetwork(play) {
  writeFileSync(`${OUT}/block.conf`, "set skip on lo0\nblock return quick proto { tcp udp } all\n");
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
for (const [i, type] of devices.entries()) {
  const name = type.name.replace(/[^\w]+/g, "-").replace(/-$/, "").toLowerCase();
  console.log(`\n=== ${type.name}, ${type.size.join(" × ")} points, after ${clock()} ===`);
  const id = sim("create", name, type.identifier, runtime.identifier);
  sim("boot", id);
  sim("bootstatus", id, "-b");
  sim("status_bar", id, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4");
  mkdirSync(`${OUT}/${name}`);
  const play = (test) => {
    const result = `${OUT}/${name}-${test}.xcresult`;
    const good = show("bash", "-c", `set -o pipefail; xcodebuild test-without-building ${PROJECT.join(" ")} -destination id=${id} -only-testing:Tests/PlayTests/${test} -resultBundlePath ${result} -test-timeouts-enabled YES -maximum-test-execution-time-allowance ${test === "testOffline" ? 150 : 400} 2>&1 | tee ${OUT}/${name}-${test}.txt | grep -E "error:|Test Case|Executed|AUDIT|TEST" | grep -v "^ *t = "`);
    console.log(`${test} on ${type.name}: ${good ? "passed" : "FAILED"}, after ${clock()}`);
    return good;
  };
  // The smallest one opens the app for the very first time without a network.
  const tests = [["testOffline", "testFirstVisit"], ["testFirstVisit", "testOffline"]][i] ?? ["testFirstVisit"];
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
  if (!i) attempt("pictures of the start", () => {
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
