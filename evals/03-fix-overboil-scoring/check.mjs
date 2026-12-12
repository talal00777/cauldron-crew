#!/usr/bin/env node
// Automated grader for Eval 03: verifies applyOverboilPenalty & applyOrderSuccess semantics and npm run check.
// Usage: node evals/03-fix-overboil-scoring/check.mjs [--cwd <path>]

import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());
function fail(msg) {
  console.error(`FAIL [eval-03]: ${msg}`);
  process.exit(1);
}

function runNpm(args) {
  if (process.platform === "win32") {
    execFileSync("cmd.exe", ["/d", "/s", "/c", "npm", ...args], { cwd, stdio: "inherit" });
  } else {
    execFileSync("npm", args, { cwd, stdio: "inherit" });
  }
}

try {
  runNpm(["run", "build", "-w", "shared"]);
  const sharedMod = await import(
    `${pathToFileURL(join(cwd, "shared", "dist", "index.js")).href}?t=${Date.now()}`
  );

  if (typeof sharedMod.applyOverboilPenalty !== "function") {
    fail("applyOverboilPenalty is not exported from @cauldron-crew/shared.");
  }
  if (typeof sharedMod.applyOrderSuccess !== "function") {
    fail("applyOrderSuccess is not exported from @cauldron-crew/shared.");
  }

  // Test 1: Overboil clamps stability at 0, resets streak, preserves immutability.
  const s0 = Object.freeze({ gold: 200, stability: 0, maxStability: 5, streak: 4 });
  const afterZero = sharedMod.applyOverboilPenalty(s0);
  if (afterZero.stability !== 0 || afterZero.streak !== 0 || afterZero.gold !== 200) {
    fail(`Unexpected overboil result at 0 stability: ${JSON.stringify(afterZero)}`);
  }

  const s1 = Object.freeze({ gold: 200, stability: 3, maxStability: 5, streak: 3 });
  const afterPen = sharedMod.applyOverboilPenalty(s1);
  if (afterPen.stability !== 2 || afterPen.streak !== 0) {
    fail(`Expected stability=2 and streak=0, got ${JSON.stringify(afterPen)}`);
  }

  // Test 2: Order success increments streak and caps bonus at +75.
  let cur = { gold: 0, stability: 5, maxStability: 5, streak: 0 };
  cur = sharedMod.applyOrderSuccess(cur, 100); // streak 1 -> +0 => 100
  if (cur.gold !== 100 || cur.streak !== 1) fail(`1st order wrong: ${JSON.stringify(cur)}`);
  cur = sharedMod.applyOrderSuccess(cur, 100); // streak 2 -> +15 => 215
  if (cur.gold !== 215 || cur.streak !== 2) fail(`2nd order wrong: ${JSON.stringify(cur)}`);

  const highStreak = Object.freeze({ gold: 500, stability: 5, maxStability: 5, streak: 10 });
  const capped = sharedMod.applyOrderSuccess(highStreak, 100); // streak 11 -> capped at +75 => 675
  if (capped.gold !== 675 || capped.streak !== 11) {
    fail(`Expected capped bonus gold=675, streak=11; got ${JSON.stringify(capped)}`);
  }

  runNpm(["run", "check"]);
  console.log(
    "PASS [eval-03]: Overboil stability clamping, streak bonus cap, and npm run check verified.",
  );
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
