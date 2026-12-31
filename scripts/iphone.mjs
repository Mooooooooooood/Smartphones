// Builds the app and plays it on Apple's Simulator: the smallest iPhone, the largest one, the folding one and an iPad.
//   npm run check:iphone                       all four, like a newcomer
//   npm run check:iphone -- smallest folding   only these
//   npm run check:iphone -- offline            the first two, and a second time while no web address can be reached (asks for the Mac's password)
//   npm run check:iphone -- smallest archive   and builds the app for real iPhones, unsigned, so nobody can install it
// Needs macOS with Xcode, no Apple account. Pictures and messages land in iphone-output/. LIMIT=45 ends it after 45 minutes at the latest.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, loadavg } from "node:os";
import { basename, join } from "node:path";

const words = process.argv.slice(2), offline = words.includes("offline"), MINUTES = 60_000;
const OUT = "iphone-output", BUILD = "ios/DerivedData", PROJECT = ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-derivedDataPath", BUILD];
const APP = "app.pawnquest", OURS = "pawnquest-"; // how the devices of this script are called
const began = Date.now(), clock = () => `${Math.round((Date.now() - began) / 1000)} s`;
// Whoever kills this script from outside loses its evidence and leaves a Simulator behind that takes the Mac's time from all that follows. So it keeps to a limit of its own.
const end = began + (Number(process.env.LIMIT) || 180) * MINUTES, left = (most) => Math.max(MINUTES / 3, Math.min(most * MINUTES, end - Date.now()));
const get = (...cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: "utf8", maxBuffer: 1 << 28, timeout: left(8), killSignal: "SIGKILL" }).trim(); // on a busy Mac nothing milder ended simctl in time
/** For pipes: stopping bash wouldn't stop what runs in them, so the alarm goes off in the program itself. */
const within = (most) => `perl -e 'alarm shift; exec @ARGV' ${Math.ceil(left(most) / 1000)}`;
const show = (script) => spawnSync("bash", ["-c", `set -o pipefail; ${script}`], { stdio: "inherit" }).status === 0;
const sim = (...args) => get("xcrun", "simctl", ...args);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const files = (dir) => readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f)));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const old of Object.values(JSON.parse(sim("list", "-j", "devices")).devices).flat().filter((d) => d.name.startsWith(OURS))) {
  spawnSync("xcrun", ["simctl", "shutdown", old.udid]);
  sim("delete", old.udid);
}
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
get("defaults", "write", "com.apple.iphonesimulator", "ConnectHardwareKeyboard", "-bool", "false"); // the Mac's keyboard would keep the phone's own away
const devices = (asked.length ? asked : Object.keys(ROLES).slice(0, offline ? 2 : 4)).map((role) => [role, named(ROLES[role])]);
const missing = devices.filter(([, type]) => !type).map(([role]) => role);
if (missing.length) throw new Error(`Not on this Mac: ${missing.join(", ")}.`);

// ---- Build once ----
if (!show(`${within(14)} xcodebuild build-for-testing ${PROJECT.join(" ")} -destination 'generic/platform=iOS Simulator' 2>&1 | tee ${OUT}/build.txt | grep -E ": (error|warning): |[*][*] .* [*][*]" | tail -40`)) {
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

/** A folding phone has two displays, and simctl wants each asked for by its number. Says which files it wrote. */
function photograph(id, file) {
  const { status, stderr } = spawnSync("xcrun", ["simctl", "io", id, "screenshot", file], { encoding: "utf8", timeout: left(2) });
  if (status === 0) return [file];
  const displays = [...(stderr ?? "").matchAll(/--display=(\d+)/g)].map(([option, number]) => [option, file.replace(".png", `-${number}.png`)]);
  if (!displays.length) throw new Error(stderr || "no answer");
  return displays.map(([option, name]) => (sim("io", id, "screenshot", option, name), name));
}

/** Plays one test of ios/App/Tests on a running device and keeps what it saw. Says whether it passed. */
function play(test, id, dir) {
  if (end - Date.now() < 3 * MINUTES) return console.log(`${test}: NOT RUN, no time left after ${clock()}`), false;
  const result = `${dir}/${test}.xcresult`, log = `${dir}/${test}.txt`;
  // After a failure Xcode would gather its own diagnostics, which takes longer than all the rest.
  const good = show(`${within(14)} xcodebuild test-without-building ${PROJECT.join(" ")} -destination id=${id} -only-testing:Tests/PlayTests/${test} -resultBundlePath ${result} -collect-test-diagnostics never -test-timeouts-enabled YES -maximum-test-execution-time-allowance 600 2>&1 | tee ${log} | grep -E "error:|Test Case|Executed|AUDIT|Reduce Motion|TEST" | grep -v "^ *t = "`);
  console.log(`${test}: ${good ? "passed" : "FAILED"}, after ${clock()}`);
  attempt("the slowest steps", () => {
    const lines = readFileSync(log, "utf8").split("\n"), steps = lines.map((l) => /^ +t = +([\d.]+)s +(.*)/.exec(l)).filter(Boolean).map(([, at, what]) => ({ at: Number(at), what }));
    const slow = steps.map((s, i) => ({ ...s, took: (steps[i + 1]?.at ?? s.at) - s.at })).sort((a, b) => b.took - a.took).slice(0, 8);
    console.log(slow.map((s) => `  ${s.took.toFixed(1)} s at ${s.at} s: ${s.what}`).join("\n"));
    if (!good) console.log(lines.slice(-50).join("\n"));
  });
  if (!good) attempt("a last picture", () => photograph(id, `${dir}/${test}-where-it-ended.png`));
  // Pictures by their own names, and whatever the page wrote to its console.
  attempt("pictures", () => {
    get("xcrun", "xcresulttool", "export", "attachments", "--path", result, "--output-path", `${dir}/raw-${test}`);
    for (const { attachments } of JSON.parse(readFileSync(`${dir}/raw-${test}/manifest.json`, "utf8"))) for (const a of attachments) renameSync(`${dir}/raw-${test}/${a.exportedFileName}`, `${dir}/${a.suggestedHumanReadableName.replace(/_\d+_[\w-]+(?=\.\w+$)/, "").replace(/[":<>|*?/]/g, "")}`); // GitHub takes no file with such a name, and then none at all
  });
  attempt("the app's log", () => {
    const dump = `${dir}/log-${test}`;
    get("xcrun", "xcresulttool", "export", "diagnostics", "--path", result, "--output-path", dump);
    const said = files(dump).filter((f) => /StandardOutput/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n").split("\n").filter((l) => /⚡️|AUDIT/.test(l));
    console.log(`The app's own log, ${said.length} lines:\n${[...new Set(said)].slice(0, 40).join("\n")}`);
    for (const f of files(dump).filter((f) => /\.(ips|crash)$/.test(f))) renameSync(f, `${dir}/${test}-${basename(f)}`);
    rmSync(dump, { recursive: true }); // 16 MB for each test: a Mac that is still busy didn't get them uploaded in 8 minutes
  });
  return good;
}

/** Sometimes Xcode doesn't find the new device yet, or gets no answer from it for minutes. That says nothing about the app, so the test may start again, once, and the log says so. */
function playOrRepeat(test, id, dir) {
  if (play(test, id, dir)) return true;
  if (!existsSync(`${dir}/${test}.txt`) || !/Unable to find a device matching|Timed out while evaluating UI query|exceeded execution time allowance|Audit failed to complete in time/.test(readFileSync(`${dir}/${test}.txt`, "utf8"))) return false;
  console.log(`REPEATED: during ${test} the Simulator gave no answer. Once more from the start, with the app freshly installed.`);
  wait(20_000);
  for (const f of [`${test}.txt`, `${test}.xcresult`]) if (existsSync(`${dir}/${f}`)) renameSync(`${dir}/${f}`, `${dir}/stalled-${f}`);
  spawnSync("xcrun", ["simctl", "uninstall", id, APP]);
  return play(test, id, dir);
}

/**
 * What a new device starts at once and this app doesn't need. GitHub's Macs never got through all of it: load 500, then no answer to anything
 * (actions/runner-images#15553). The names are the ones measured in quran/quran-ios#1391, without sharingd, which the share sheet may ask.
 */
const LEFT_OUT = `PosterBoard chronod contacts.postersyncd liveactivitiesd nanotimekitcompaniond nanoprefsyncd activitysharingd activityawardsd wcd
  mobileassetd assetsubscriptiond triald modelcatalogd modelmanagerd jetpackassetd managedassetsd accessibility.axassetsd assetsd assetsd.nebulad
  photoanalysisd mediaanalysisd medialibraryd itunescloudd cmfsyncagent healthd healthappd fitcore fitnesscoachingd fitnessintelligenced
  ScreenTimeAgent ScreenTimeSettingsAgent FamilyControlsAgent UsageTrackingAgent familycircled familynotification dmd ManagedSettingsAgent
  assistantd assistant_cdmd siriactionsd siriinferenced siriknowledged sirittsd corespeechd speechmaintenanced intelligenceplatformd
  intelligenceflowd intelligencecontextd generativeexperiencesd mlhostd textunderstandingd spotlightknowledged spotlightknowledged.updater searchd
  hybridsearchd fileindexerd linkd biomesyncd suggestd parsecd parsec-fbf voicebankingd translationd tipsd peopled remindd calaccessd
  dataaccess.dataaccessd email.maild icloudmailagent newsd homed homeeventsd weatherd findmy.findmylocated Maps.mapssyncd navd routined
  SafariBookmarksSyncAgent gamed passd financed tvremoted carkitd avatarsd ClipServices.clipserviced sociallayerd
  businessservicesd geoanalyticsd amsengagementd ap.promotedcontentd ap.adprivacyd appstored followupd protectedcloudstorage.protectedcloudkeysyncing
  cksharingmanagementd AuthenticationServicesCore.AuthenticationServicesAgent apsd identityservicesd ids_simd rapportd eligibilityd
  diagnosticextensionsd purplebuddy.budd revisiond replicatord`.split(/\s+/);
/** launchd reads this file when the device starts, so it has to lie there before the first start. `simctl boot --disabledJob` changes nothing. */
function leaveOut(id) {
  const dir = `/private/var/tmp/com.apple.CoreSimulator.SimDevice.${id}`;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeFileSync(`${dir}/disabled.plist`, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>${LEFT_OUT.map((name) => `<key>com.apple.${name}</key><true/>`).join("")}</dict></plist>
`);
}

/** One device from the first start to the last picture. Says whether everything on it went well. */
function visit([role, type]) {
  const name = type.name.replace(/[^\w]+/g, "-").replace(/-$/, "").toLowerCase(), dir = `${OUT}/${name}`;
  console.log(`\n=== ${role}: ${type.name}, ${type.runtime.name}, after ${clock()} ===`);
  mkdirSync(dir);
  const id = sim("create", OURS + name, type.identifier, type.runtime.identifier);
  leaveOut(id);
  sim("boot", id);
  sim("bootstatus", id, "-b");
  // Whatever is asked of a new device while it still tidies up may take minutes.
  for (let n = 1; n <= 36 && loadavg()[0] > 5 * availableParallelism(); n++) {
    wait(10_000);
    if (n % 12 === 0) attempt("who is busy", () => console.log(`load ${loadavg()[0].toFixed(0)} after ${clock()}: ${get("ps", "-Aro", "%cpu,comm").split("\n").slice(1, 6).map((l) => l.trim().replace(/ .*\//, " ")).join(", ")}`));
  }
  console.log(`ready after ${clock()}, load ${loadavg()[0].toFixed(1)} on ${availableParallelism()} processors`);
  attempt("a tidy status bar", () => sim("status_bar", id, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4"));
  // Before every tap a test waits until nothing moves any more, and on Home something always does. So the tests see the calm version.
  const calm = (on) => sim("spawn", id, "defaults", "write", "com.apple.Accessibility", "ReduceMotionEnabled", "-bool", String(on));
  calm(true);
  attempt("a keyboard without its introduction", () => sim("spawn", id, "defaults", "write", "com.apple.keyboard.preferences", "DidShowContinuousPathIntroduction", "-bool", "true"));
  attempt("its size", () => {
    for (const file of photograph(id, `${dir}/before.png`)) {
      const png = readFileSync(file);
      console.log(`its screen: ${png.readUInt32BE(16)} × ${png.readUInt32BE(20)} pixels`);
    }
  });
  const results = [], uninstall = () => spawnSync("xcrun", ["simctl", "uninstall", id, APP]); // each of these three is a newcomer
  if (offline) {
    results.push(withoutNetwork(() => playOrRepeat("testOffline", id, dir))); // first, so that nothing is left from a visit with a network
    uninstall();
  }
  results.push(playOrRepeat("testWelcome", id, dir));
  uninstall();
  results.push(playOrRepeat("testFirstVisit", id, dir));
  if (role === "smallest iPhone") {
    // What iOS may do when the phone runs out of space. The first visit has left something to lose.
    results.push(attempt("emptying the web view's storage", () => {
      spawnSync("xcrun", ["simctl", "terminate", id, APP]);
      wait(5_000); // the web view's own processes end a moment later
      const storage = join(sim("get_app_container", id, APP, "data"), "Library/WebKit"), lost = files(storage).filter((f) => /IndexedDB/.test(f)).length;
      if (!lost) throw new Error("There is no database in it.");
      rmSync(storage, { recursive: true });
      console.log(`The web view's storage is empty now, ${lost} files of the database are gone`);
      return play("testBroughtBack", id, dir);
    }) ?? false);
    results.push(play("testImport", id, dir));
    results.push(playOrRepeat("testAudit", id, dir));
    // The website in Safari, and once more when its server is gone.
    const server = spawn("python3", ["-m", "http.server", "8123", "--bind", "127.0.0.1", "--directory", "out"], { stdio: "ignore" });
    const inSafari = (test) => attempt(test, () => (sim("openurl", id, "http://localhost:8123/"), play(test, id, dir))) ?? false;
    results.push(inSafari("testWebsite"));
    server.kill();
    results.push(inSafari("testWebsiteOffline"));
    const restart = () => { spawnSync("xcrun", ["simctl", "terminate", id, APP]); spawn("xcrun", ["simctl", "launch", id, APP]); }; // doesn't wait for the app
    attempt("pictures of the start", () => {
      restart();
      for (let n = 0, from = Date.now(); n < 8 && Date.now() - from < MINUTES / 2; n++) photograph(id, `${dir}/start-${n}-${Date.now() - from}ms.png`);
    });
    attempt("the largest text", () => {
      sim("ui", id, "content_size", "accessibility-extra-extra-extra-large");
      restart();
      wait(20_000);
      photograph(id, `${dir}/largest-text.png`);
      sim("ui", id, "content_size", "large");
    });
    // Last of all, because it may keep the Mac busy: what the moving picture of Home costs without a graphics chip.
    for (const still of [true, false]) attempt("the cost of Home", () => {
      calm(still);
      restart();
      wait(20_000);
      console.log(`Home ${still ? "in the calm version" : "with all its motion"}, processor time in per cent of one core:\n${get("bash", "-c", "top -l 2 -s 10 -n 6 -o cpu -stats command,cpu | tail -6")}`);
    });
  }
  sim("shutdown", id);
  sim("delete", id);
  return results.every(Boolean);
}
/** The app as it would go to Apple, but unsigned: does it build for real iPhones, and what is in it? */
function archive() {
  console.log(`\n=== for real iPhones, after ${clock()} ===`);
  const to = `${BUILD}/App.xcarchive`, inside = `${to}/Products/Applications/App.app`;
  if (!show(`${within(14)} xcodebuild archive ${PROJECT.join(" ")} -configuration Release -destination 'generic/platform=iOS' -archivePath ${to} CODE_SIGNING_ALLOWED=NO 2>&1 | tee ${OUT}/archive.txt | grep -E ": (error|warning): |[*][*] .* [*][*]" | tail -20`)) {
    console.log(get("tail", "-40", `${OUT}/archive.txt`));
    return false;
  }
  const info = (key) => get("plutil", "-extract", key, "raw", `${inside}/Info.plist`);
  console.log(`${info("CFBundleIdentifier")} ${info("CFBundleShortVersionString")} (${info("CFBundleVersion")}) for ${get("lipo", "-archs", `${inside}/App`)}, iOS ${info("MinimumOSVersion")} and later, built with ${info("DTSDKName")} and Xcode ${info("DTXcode")}, ${get("du", "-sh", inside).split("\t")[0]}`);
  console.log(`privacy manifests: ${files(inside).filter((f) => f.endsWith("PrivacyInfo.xcprivacy")).map((f) => f.slice(inside.length + 1)).join(", ") || "none"}`);
  return existsSync(`${inside}/public/index.html`);
}

// One device after the other: a device that can't be started is a failure of its own and doesn't end the run.
const passed = devices.map((device) => attempt(`the ${device[0]}`, () => visit(device)) ?? false).filter(Boolean).length;
console.log(`\n${app}\n${passed} of ${devices.length} devices passed`);
const archived = !words.includes("archive") || (attempt("the archive", archive) ?? false);
process.exit(passed === devices.length && archived ? 0 : 1);
