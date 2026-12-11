#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

// Configure repository git hooks cleanly on npm install (cross-platform).
if (!existsSync(".git")) {
  console.log("[prepare] No .git directory found; skipping git hook installation.");
  process.exit(0);
}

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "inherit" });
  console.log("[prepare] Configured git core.hooksPath -> .githooks");
} catch (err) {
  console.warn(
    "[prepare] Could not configure core.hooksPath:",
    err instanceof Error ? err.message : err,
  );
}
