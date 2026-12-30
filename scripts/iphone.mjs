// Builds the app and plays it on Apple's Simulator: the smallest iPhone, the largest one, the folding one and an iPad.
// `npm run check:iphone -- offline` plays on the first two while no web address can be reached.
// Needs macOS with Xcode, no Apple account. Pictures and messages land in iphone-output/ and iphone-offline/.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const offline = process.argv[2] === "offline", test = offline ? "testOffline" : "testFirstVisit", MINUTES = 60_000;
const OUT = offline ? "iphone-offline" : "iphone-output", BUILD = "ios/DerivedData", PROJECT = ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-derivedDataPath", BUILD];
const get = (...cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: "utf8", maxBuffer: 1 << 28, timeout: 10 * MINUTES }).trim();
const show = (...cmd) => spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", timeout: 20 * MINUTES }).status === 0;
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
const all = { "smallest iPhone": /^iPhone SE/, "largest iPhone": /^iPhone .*Pro Max/, "folding iPhone": /^iPhone Duo/, iPad: /^iPad Pro 13/ };
const devices = Object.entries(all).slice(0, offline ? 2 : 4).map(([role, name]) => [role, named(name)]);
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

/** One device from the first start to the last picture. Says whether everything on it went well. */
function visit([role, type]) {
  const name = type.name.replace(/[^\w]+/g, "-").replace(/-$/, "").toLowerCase();
  console.log(`\n=== ${role}: ${type.name}, ${type.runtime.name}, after ${clock()} ===`);
  const id = sim("create", name, type.identifier, type.runtime.identifier);
  sim("boot", id);
  sim("bootstatus", id, "-b");
  sim("status_bar", id, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4");
  mkdirSync(`${OUT}/${name}`);
  attempt("its size", () => {
    sim("io", id, "screenshot", `${OUT}/${name}/home.png`);
    const png = readFileSync(`${OUT}/${name}/home.png`);
    console.log(`started after ${clock()}, screen ${png.readUInt32BE(16)} × ${png.readUInt32BE(20)} pixels`);
  });
  const result = `${OUT}/${name}.xcresult`;
  const good = show("bash", "-c", `set -o pipefail; xcodebuild test-without-building ${PROJECT.join(" ")} -destination id=${id} -only-testing:Tests/PlayTests/${test} -resultBundlePath ${result} -test-timeouts-enabled YES -maximum-test-execution-time-allowance 900 2>&1 | tee ${OUT}/${name}.txt | grep -E "error:|Test Case|Executed|AUDIT|TEST" | grep -v "^ *t = "`);
  console.log(`${test} on ${type.name}: ${good ? "passed" : "FAILED"}, after ${clock()}`);

  // Pictures by their own names, and whatever the page wrote to its console.
  attempt("pictures", () => {
    get("xcrun", "xcresulttool", "export", "attachments", "--path", result, "--output-path", `${OUT}/${name}/raw`);
    for (const { attachments } of JSON.parse(readFileSync(`${OUT}/${name}/raw/manifest.json`, "utf8"))) for (const a of attachments) renameSync(`${OUT}/${name}/raw/${a.exportedFileName}`, `${OUT}/${name}/${a.suggestedHumanReadableName.replace(/_\d+_[\w-]+(?=\.\w+$)/, "")}`);
  });
  attempt("the app's log", () => {
    get("xcrun", "xcresulttool", "export", "diagnostics", "--path", result, "--output-path", `${OUT}/${name}/log`);
    const said = files(`${OUT}/${name}/log`).filter((f) => /StandardOutput/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n").split("\n").filter((l) => l.includes("⚡️"));
    console.log(`The app's own log, ${said.length} lines:\n${[...new Set(said)].slice(0, 40).join("\n")}`);
  });

  // The first seconds after a tap on the icon, one picture after the other.
  if (role === "smallest iPhone" && !offline) attempt("pictures of the start", () => {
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
  return good;
}
// One device after the other: a device that can't be started is a failure of its own and doesn't end the run.
const tour = () => devices.map((device) => attempt(`the ${device[0]}`, () => visit(device)) ?? false);
const passed = (offline ? withoutNetwork(tour) : tour()).filter(Boolean).length;
console.log(`\n${app}\n${passed} of ${devices.length} devices passed`);
process.exit(passed === devices.length ? 0 : 1);
