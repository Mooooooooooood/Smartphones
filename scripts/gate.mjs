/**
 * The full gate in one command: types, lint, both builds, known security holes and every
 * `test:*` suite listed in package.json, so a new suite can't be forgotten here or in CI.
 *
 *   node scripts/gate.mjs [folder for gate.txt]
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
const suites = Object.keys(scripts).filter((s) => s.startsWith("test:"));

// The builds share .next, and tsc reads the types they write there: one lane.
const builds = ["npx tsc --noEmit", "npm run build", "npm run build:static"];
const others = ["npm run lint", "npm audit --audit-level=high", ...suites.map((s) => `npm run ${s}`)];

const results = [];
function run(command) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(command, { shell: true, env: { ...process.env, NO_COLOR: "1" } });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      results.push({ command, code, seconds, output: stripVTControlCharacters(output).trim() });
      console.log(`${code === 0 ? "PASS" : "FAIL"}  ${seconds.padStart(6)} s  ${command}`);
      resolve();
    });
  });
}
async function lane(queue) {
  while (queue.length) await run(queue.shift());
}

// Slowest suites first, so the lanes finish together.
const slow = ["npm run test:bot", "npm run test:openings"];
const queue = [...others].sort((a, b) => slow.includes(b) - slow.includes(a));
await Promise.all([lane([...builds]), lane(queue), lane(queue), lane(queue)]);

const failed = results.filter((r) => r.code !== 0);
const verdict = failed.length
  ? `GATE FAILED: ${failed.map((r) => r.command).join(", ")}`
  : `GATE PASSED: ${results.length} of ${results.length} commands`;
console.log(verdict);

const folder = process.argv[2];
if (folder) {
  mkdirSync(folder, { recursive: true });
  const order = [...builds, ...others];
  const sorted = order.map((c) => results.find((r) => r.command === c));
  writeFileSync(
    join(folder, "gate.txt"),
    [
      verdict,
      `Node ${process.version}`,
      "",
      ...sorted.map((r) => `${r.code === 0 ? "PASS" : "FAIL"}  exit ${r.code}  ${r.seconds} s  ${r.command}`),
      ...sorted.map((r) => `\n===== ${r.command} (exit ${r.code}) =====\n${r.output}`),
      "",
    ].join("\n"),
  );
}
process.exit(failed.length ? 1 : 0);
