#!/usr/bin/env node
// Runs all automated agent eval checks in evals/*/check.mjs and prints a summary report.
// Usage: node scripts/run-evals.mjs [--cwd <path>] [--only <eval-folder>]

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2);
const cwdIdx = argv.indexOf("--cwd");
const onlyIdx = argv.indexOf("--only");
const targetCwd = resolve(cwdIdx >= 0 ? argv[cwdIdx + 1] : process.cwd());
const onlyDir = onlyIdx >= 0 ? argv[onlyIdx + 1] : null;

const evalsRoot = resolve(process.cwd(), "evals");
const dirs = readdirSync(evalsRoot)
  .filter((d) => !d.startsWith(".") && existsSync(join(evalsRoot, d, "check.mjs")))
  .filter((d) => !onlyDir || d === onlyDir)
  .sort();

const results = [];
for (const dir of dirs) {
  const script = join(evalsRoot, dir, "check.mjs");
  console.log(`\n=== Running eval: ${dir} ===`);
  const res = spawnSync(process.execPath, [script, "--cwd", targetCwd], {
    stdio: "inherit",
  });
  results.push({ dir, passed: res.status === 0, code: res.status ?? 1 });
}

console.log("\n=== Eval Summary ===");
for (const r of results) {
  console.log(`  [${r.passed ? "PASS" : "FAIL"}] ${r.dir} (exit ${r.code})`);
}

const passedCount = results.filter((r) => r.passed).length;
console.log(`Total: ${passedCount}/${results.length} passed.`);
process.exit(passedCount === results.length ? 0 : 1);
