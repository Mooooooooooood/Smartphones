// Builds the app and plays it on Apple's Simulator: the smallest iPhone, the largest one, the folding one and an iPad.
//   npm run check:iphone                       all four, like a newcomer
//   npm run check:iphone -- smallest folding   only these
//   npm run check:iphone -- offline            the first two, and a second time while no web address can be reached (asks for the Mac's password)
// Needs macOS with Xcode, no Apple account. Pictures and messages land in iphone-output/.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const words = process.argv.slice(2), offline = words.includes("offline"), MINUTES = 60_000;
const OUT = "iphone-output", BUILD = "ios/DerivedData", PROJECT = ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-derivedDataPath", BUILD];
const get = (...cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: "utf8", maxBuffer: 1 << 28, timeout: 8 * MINUTES }).trim();
const show = (...cmd) => spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", timeout: 14 * MINUTES }).status === 0;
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
// Apple's list has the newest device first. Each one gets the newest system it runs: one that came with a single phone runs only that phone.
const types = [...new Map(runtimes.flatMap((r) => r.supportedDeviceTypes.map((t) => [t.identifier, { ...t, runtime: r }]))).values()];
console.log(`\nSDK ${sdk} runs: ${types.map((t) => `${t.name} (${t.runtime.name})`).join(", ")}`);
// By name, because the list has no sizes. No phone with iOS 16 or later is smaller than the SE, and none larger than a Pro Max.
const named = (name) => types.find((t) => name.test(t.name));
const ROLES = { "smallest iPhone": /^iPhone SE/, "largest iPhone": /^iPhone .*Pro Max/, "folding iPhone": /^iPhone Duo/, "large iPad": /^iPad Pro 13/ };
const asked = Object.keys(ROLES).filter((role) => words.some((w) => role.split(" ").includes(w)));
const devices = (asked.length ? asked : Object.keys(ROLES).slice(0, offline ? 2 : 4)).map((role) => [role, named(ROLES[role])]);
const missing = devices.filter(([, type]) => !type).map(([role]) => role);
if (missing.length) throw new Error(`Not on this Mac: ${missing.join(", ")}.`);

// ---- Build once ----
if (!show("bash", "-c", `set -o pipefail; xcodebuild build-for-testing ${PROJECT.join(" ")} -destination 'generic/platform=iOS Simulator' 2>&1 | tee ${OUT}/build.txt | grep -E ": (error|warning): |[*][*] .* [*][*]" | tail -40`)) {
  console.log(get("tail", "-60", `${OUT}/build.txt`));
  process.exit(1);
}
const app = files(`${BUILD}/Build/Products`).find((f) => f.endsWith("/App.app"));

/**
 * While `play` runs no web address answers in the Simulator: it follows the Mac's proxies, and this one is dead. The test makes sure of it.
 * Only GitHub's own addresses stay open. Cutting the whole Mac off made GitHub give the machine up, and the run with it.
 */
function withoutNetwork(play) {
  if (/(HTTPS?|SOCKS|ProxyAutoConfig)Enable : 1/.test(get("scutil", "--proxy"))) throw new Error("This Mac already goes through a proxy, which this check would overwrite.");
  const services = get("networksetup", "-listallnetworkservices").split("\n").slice(1).filter((s) => !s.startsWith("*"));
  const set = (what, ...values) => services.forEach((s) => get("sudo", "networksetup", `-set${what}`, s, ...values));
  const before = get("networksetup", "-getproxybypassdomains", services[0]).split("\n").filter((d) => !d.includes(" "));
  try {
    set("proxybypassdomains", ...before, "localhost", "127.0.0.1", ...["github.com", "githubusercontent.com", "windows.net", "azure.com", "microsoft.com", "visualstudio.com"].flatMap((d) => [d, `*.${d}`]));
    set("webproxy", "127.0.0.1", "9");
    set("securewebproxy", "127.0.0.1", "9");
    return play();
  } finally {
    set("webproxystate", "off");
    set("securewebproxystate", "off");
    set("proxybypassdomains", ...(before.length ? before : ["Empty"]));
  }
}

/** Gathering evidence must not end the run. */
const attempt = (what, job) => { try { return job(); } catch (e) { console.log(`Not done: ${what}. ${String(e.stderr || e.message).trim().split("\n")[0]}`); } };

/** Plays one test of ios/App/Tests on a running device and keeps what it saw. Says whether it passed. */
function play(test, id, dir) {
  const result = `${dir}/${test}.xcresult`, log = `${dir}/${test}.txt`;
  // After a failure Xcode would gather its own diagnostics, which takes longer than all the rest.
  const good = show("bash", "-c", `set -o pipefail; xcodebuild test-without-building ${PROJECT.join(" ")} -destination id=${id} -only-testing:Tests/PlayTests/${test} -resultBundlePath ${result} -collect-test-diagnostics never -test-timeouts-enabled YES -maximum-test-execution-time-allowance 600 2>&1 | tee ${log} | grep -E "error:|Test Case|Executed|AUDIT|Reduce Motion|TEST" | grep -v "^ *t = "`);
  console.log(`${test}: ${good ? "passed" : "FAILED"}, after ${clock()}`);
  attempt("the slowest steps", () => {
    const lines = readFileSync(log, "utf8").split("\n"), steps = lines.map((l) => /^ +t = +([\d.]+)s +(.*)/.exec(l)).filter(Boolean).map(([, at, what]) => ({ at: Number(at), what }));
    const slow = steps.map((s, i) => ({ ...s, took: (steps[i + 1]?.at ?? s.at) - s.at })).sort((a, b) => b.took - a.took).slice(0, 8);
    console.log(slow.map((s) => `  ${s.took.toFixed(1)} s at ${s.at} s: ${s.what}`).join("\n"));
    if (!good) console.log(lines.slice(-50).join("\n"));
  });
  // Pictures by their own names, and whatever the page wrote to its console.
  attempt("pictures", () => {
    get("xcrun", "xcresulttool", "export", "attachments", "--path", result, "--output-path", `${dir}/raw-${test}`);
    for (const { attachments } of JSON.parse(readFileSync(`${dir}/raw-${test}/manifest.json`, "utf8"))) for (const a of attachments) renameSync(`${dir}/raw-${test}/${a.exportedFileName}`, `${dir}/${a.suggestedHumanReadableName.replace(/_\d+_[\w-]+(?=\.\w+$)/, "")}`);
  });
  attempt("the app's log", () => {
    get("xcrun", "xcresulttool", "export", "diagnostics", "--path", result, "--output-path", `${dir}/log-${test}`);
    const said = files(`${dir}/log-${test}`).filter((f) => /StandardOutput/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n").split("\n").filter((l) => l.includes("⚡️"));
    console.log(`The app's own log, ${said.length} lines:\n${[...new Set(said)].slice(0, 40).join("\n")}`);
  });
  return good;
}

/** One device from the first start to the last picture. Says whether everything on it went well. */
function visit([role, type]) {
  const name = type.name.replace(/[^\w]+/g, "-").replace(/-$/, "").toLowerCase(), dir = `${OUT}/${name}`;
  console.log(`\n=== ${role}: ${type.name}, ${type.runtime.name}, after ${clock()} ===`);
  mkdirSync(dir);
  const id = sim("create", name, type.identifier, type.runtime.identifier);
  sim("boot", id);
  sim("bootstatus", id, "-b");
  sim("status_bar", id, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4");
  // Before every tap a test waits until nothing moves any more, and on Home something always does. So the tests see the calm version.
  const calm = (on) => sim("spawn", id, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", String(on));
  calm(true);
  attempt("its size", () => {
    sim("io", id, "screenshot", `${dir}/before.png`);
    const png = readFileSync(`${dir}/before.png`);
    console.log(`started after ${clock()}, screen ${png.readUInt32BE(16)} × ${png.readUInt32BE(20)} pixels`);
  });
  const results = [play("testFirstVisit", id, dir)];
  if (offline) {
    sim("uninstall", id, "app.pawnquest"); // nothing may be left from the visit with a network
    results.push(withoutNetwork(() => play("testOffline", id, dir)));
  }

  // The first seconds after a tap on the icon, one picture after the other, with everything that moves.
  if (role === "smallest iPhone") attempt("pictures of the start", () => {
    calm(false);
    spawnSync("xcrun", ["simctl", "terminate", id, "app.pawnquest"]); // says no when it isn't running
    sim("launch", id, "app.pawnquest");
    for (let n = 0, from = Date.now(); n < 10; n++) { sim("io", id, "screenshot", `${dir}/start-${n}-${Date.now() - from}ms.png`); wait(100); }
    sim("ui", id, "content_size", "accessibility-extra-extra-extra-large");
    sim("terminate", id, "app.pawnquest");
    sim("launch", id, "app.pawnquest");
    wait(4000);
    sim("io", id, "screenshot", `${dir}/largest-text.png`);
    sim("ui", id, "content_size", "large");
    calm(true);
  });
  if (role === "smallest iPhone") results.push(play("testAudit", id, dir));
  sim("shutdown", id);
  sim("delete", id);
  return results.every(Boolean);
}
// One device after the other: a device that can't be started is a failure of its own and doesn't end the run.
const passed = devices.map((device) => attempt(`the ${device[0]}`, () => visit(device)) ?? false).filter(Boolean).length;
console.log(`\n${app}\n${passed} of ${devices.length} devices passed`);
process.exit(passed === devices.length ? 0 : 1);
