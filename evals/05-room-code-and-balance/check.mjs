#!/usr/bin/env node
// Automated grader for Eval 05: dynamically verifies generateRoomCode and lobby wing-balancing rules.

import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());

function fail(msg) {
  console.error(`FAIL [eval-05]: ${msg}`);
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
  const rcMod = await import(
    `${pathToFileURL(join(cwd, "shared", "dist", "roomCode.js")).href}?t=${Date.now()}`
  );
  const lobbyMod = await import(
    `${pathToFileURL(join(cwd, "shared", "dist", "lobby.js")).href}?t=${Date.now()}`
  );

  for (let i = 0; i < 20; i++) {
    const code = rcMod.generateRoomCode();
    if (typeof code !== "string" || code.length !== 6 || /[01ILO]/.test(code)) {
      fail(`Invalid generated room code: ${JSON.stringify(code)}`);
    }
  }

  if (lobbyMod.pickBalancedWing(["east"]) !== "west") {
    fail("pickBalancedWing(['east']) must return 'west'.");
  }
  if (lobbyMod.hasBalancedWings(["east", "east"]) !== false) {
    fail("hasBalancedWings(['east', 'east']) must return false.");
  }
  if (lobbyMod.hasBalancedWings(["east", "west"]) !== true) {
    fail("hasBalancedWings(['east', 'west']) must return true.");
  }

  runNpm(["run", "check"]);
  console.log("PASS [eval-05]: Room code alphabet, wing balancing, and npm run check verified.");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
