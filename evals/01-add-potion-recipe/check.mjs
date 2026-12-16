#!/usr/bin/env node
// Automated grader for Eval 01: verifies aether_brew recipe export, behavior, tests, and npm run check.
// Usage: node evals/01-add-potion-recipe/check.mjs [--cwd <path>]

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());
function fail(msg) {
  console.error(`FAIL [eval-01]: ${msg}`);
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
  // 1. Ensure shared has a test referencing aether_brew.
  const sharedSrc = join(cwd, "shared", "src");
  const testFiles = readdirSync(sharedSrc).filter((f) => /\.test\.ts$/.test(f));
  const hasRecipeTest = testFiles.some((f) =>
    readFileSync(join(sharedSrc, f), "utf8").includes("aether_brew"),
  );
  if (!hasRecipeTest) {
    fail('No Vitest file under shared/src/*.test.ts tests "aether_brew".');
  }

  // 2. Build shared and dynamically verify the exported recipe definition & matching behavior.
  runNpm(["run", "build", "-w", "shared"]);
  const sharedMod = await import(
    `${pathToFileURL(join(cwd, "shared", "dist", "index.js")).href}?t=${Date.now()}`
  );

  const recipes = Array.isArray(sharedMod.RECIPES)
    ? sharedMod.RECIPES
    : sharedMod.RECIPES && typeof sharedMod.RECIPES === "object"
      ? Object.values(sharedMod.RECIPES)
      : [];

  const aether =
    typeof sharedMod.getRecipeById === "function"
      ? sharedMod.getRecipeById("aether_brew")
      : recipes.find((r) => r?.id === "aether_brew");

  if (!aether) {
    fail('Exported shared module does not expose recipe with id "aether_brew".');
  }
  if (aether.name !== "Aether Brew") {
    fail(`Expected name "Aether Brew", got ${JSON.stringify(aether.name)}.`);
  }
  const ingredients = [...(aether.ingredients ?? [])].sort();
  if (JSON.stringify(ingredients) !== JSON.stringify(["crystal_dew", "moonleaf", "star_dust"])) {
    fail(
      `Expected ingredients [crystal_dew, moonleaf, star_dust], got ${JSON.stringify(ingredients)}.`,
    );
  }
  if (aether.brewTimeSeconds !== 5.5) {
    fail(`Expected brewTimeSeconds 5.5, got ${aether.brewTimeSeconds}.`);
  }
  if (aether.gold !== 190) {
    fail(`Expected gold 190, got ${aether.gold}.`);
  }
  if (aether.triggersSurge !== true) {
    fail(`Expected triggersSurge true, got ${aether.triggersSurge}.`);
  }

  if (typeof sharedMod.findMatchingRecipe === "function") {
    const matched = sharedMod.findMatchingRecipe(["star_dust", "moonleaf", "crystal_dew"]);
    if (!matched || matched.id !== "aether_brew") {
      fail("findMatchingRecipe failed order-independent match for aether_brew.");
    }
    const partial = sharedMod.findMatchingRecipe(["moonleaf", "crystal_dew"]);
    if (partial?.id === "aether_brew") {
      fail("findMatchingRecipe falsely matched partial ingredients to aether_brew.");
    }
    const unmatchedPartial = sharedMod.findMatchingRecipe(["moonleaf", "star_dust"]);
    if (unmatchedPartial !== null) {
      fail(
        `findMatchingRecipe expected null for unmatched partial [moonleaf, star_dust], got ${JSON.stringify(unmatchedPartial?.id)}.`,
      );
    }
    const superset = sharedMod.findMatchingRecipe([
      "moonleaf",
      "crystal_dew",
      "star_dust",
      "emberroot",
    ]);
    if (superset !== null) {
      fail(
        `findMatchingRecipe expected null for 4-ingredient superset, got ${JSON.stringify(superset?.id)}.`,
      );
    }
  }

  if (typeof sharedMod.canAddIngredientToCauldron === "function") {
    const canUpgrade = sharedMod.canAddIngredientToCauldron(
      ["moonleaf", "crystal_dew"],
      "star_dust",
    );
    if (canUpgrade !== true) {
      fail(
        "canAddIngredientToCauldron must allow adding star_dust to [moonleaf, crystal_dew] for aether_brew.",
      );
    }
  }

  // 3. Run full one-command check gate.
  runNpm(["run", "check"]);
  console.log("PASS [eval-01]: aether_brew recipe, tests, and npm run check verified.");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
