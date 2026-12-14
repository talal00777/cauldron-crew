#!/usr/bin/env node
// Automated grader for Eval 06: verifies server input sanitization and /health tests.

import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());

function fail(msg) {
  console.error(`FAIL [eval-06]: ${msg}`);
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
  runNpm(["run", "build", "-w", "server"]);
  const guardMod = await import(
    `${pathToFileURL(join(cwd, "server", "dist", "inputGuard.js")).href}?t=${Date.now()}`
  );

  const sanitized = guardMod.sanitizePlayerName("  <b>VeryLongAlchemistName12345</b>");
  if (sanitized.includes("<") || sanitized.includes(">") || sanitized.length > 16) {
    fail(`sanitizePlayerName failed safety bounds: ${JSON.stringify(sanitized)}`);
  }
  const input = guardMod.parseRawInput({ moveX: 99, moveY: Number.NaN, interact: 1 });
  if (input.moveX !== 1 || input.moveY !== 0 || input.interact !== true) {
    fail(`parseRawInput failed clamping: ${JSON.stringify(input)}`);
  }

  runNpm(["run", "check"]);
  console.log(
    "PASS [eval-06]: Server input sanitization, /health tests, and npm run check verified.",
  );
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
