#!/usr/bin/env node
// Automated grader for Eval 02: verifies pure botPolicy Mana Surge priority and input-only bot invariant.
// Usage: node evals/02-bot-surge-priority/check.mjs [--cwd <path>]

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());
function fail(msg) {
  console.error(`FAIL [eval-02]: ${msg}`);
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
  const policyPath = join(cwd, "shared", "src", "botPolicy.ts");
  const testPath = join(cwd, "shared", "src", "botPolicy.test.ts");
  if (!existsSync(policyPath)) fail("shared/src/botPolicy.ts is missing.");
  if (!existsSync(testPath)) fail("shared/src/botPolicy.test.ts is missing.");

  // Static invariant check: no direct room.state mutations inside server/src/bots/
  const botsDir = join(cwd, "server", "src", "bots");
  if (existsSync(botsDir)) {
    for (const file of readdirSync(botsDir).filter(
      (f) => /\.ts$/.test(f) && !/\.test\.ts$/.test(f),
    )) {
      const text = readFileSync(join(botsDir, file), "utf8");
      if (/\b(?:room|this)\.state\.[A-Za-z0-9_.]+\s*=/.test(text)) {
        fail(
          `server/src/bots/${file} appears to mutate room.state directly instead of emitting PlayerInput.`,
        );
      }
    }
  }

  runNpm(["run", "build", "-w", "shared"]);
  const sharedMod = await import(
    `${pathToFileURL(join(cwd, "shared", "dist", "index.js")).href}?t=${Date.now()}`
  );
  if (typeof sharedMod.decideBotInput !== "function") {
    fail("decideBotInput is not exported from @cauldron-crew/shared.");
  }

  // Behavioral check: bot standing at East Mana Valve during an active surge must hold interact.
  const eastValvePos = { x: 400, y: 500 };
  const westValvePos = { x: 560, y: 500 };
  const snapshot = {
    activeSurge: { active: true, remainingSeconds: 8, progressSeconds: 0 },
    stations: [
      { id: "east_valve", kind: "mana_valve", wing: "east", x: eastValvePos.x, y: eastValvePos.y },
      { id: "west_valve", kind: "mana_valve", wing: "west", x: westValvePos.x, y: westValvePos.y },
    ],
    players: [
      { id: "bot-east", wing: "east", x: eastValvePos.x, y: eastValvePos.y, heldItem: null },
      { id: "bot-west", wing: "west", x: westValvePos.x + 120, y: westValvePos.y, heldItem: null },
    ],
    orders: [],
    counterSlots: [],
    cauldrons: [],
  };

  const eastAction = sharedMod.decideBotInput(snapshot, "bot-east");
  if (
    !eastAction ||
    eastAction.interact !== true ||
    eastAction.moveX !== 0 ||
    eastAction.moveY !== 0
  ) {
    fail(
      `East bot at valve during surge must hold interact without moving; got ${JSON.stringify(eastAction)}`,
    );
  }

  const westAction = sharedMod.decideBotInput(snapshot, "bot-west");
  if (!westAction || !(westAction.moveX < 0)) {
    fail(
      `West bot right of valve during surge must move left toward valve (moveX < 0); got ${JSON.stringify(westAction)}`,
    );
  }

  runNpm(["run", "check"]);
  console.log("PASS [eval-02]: Bot Mana Surge prioritization and input-only invariant verified.");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
