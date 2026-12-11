#!/usr/bin/env node
// Claude Code PreToolUse safety guardrail (H8).
// Reads tool-call JSON from stdin and blocks unsafe agent actions:
// 1. Direct pushes to main, force pushes, or --no-verify hook bypasses.
// 2. Setting GitHub Project #2 status to Accepted (d215e77e) or Done (2d0fa787) — human gate violation.
// 3. Merging PRs via `gh pr merge` without explicit human acceptance (`HUMAN_ACCEPTED_PR=1`).
// 4. Modifying protected CI, security, git-hook, or guardrail scripts without explicit approval.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const FORBIDDEN_OPTION_IDS = ["d215e77e", "2d0fa787"]; // Accepted, Done on Project #2

const PROTECTED_FILES = [
  /\.github\/workflows\/(?:ci|security|guardrails|qa-gate)\.ya?ml$/i,
  /\.githooks\/(?:commit-msg|pre-commit|pre-push)$/i,
  /scripts\/(?:claude-guard|check-commit-msg|check-qa-gate)\.mjs$/i,
];

export function evaluateToolCall(payload) {
  const toolName = String(payload?.tool_name ?? payload?.toolName ?? "");
  const input = payload?.tool_input ?? payload?.toolInput ?? {};

  if (toolName === "Bash") {
    const cmd = String(input.command ?? "");

    if (/\bgit\s+commit\b.*--no-verify\b/i.test(cmd)) {
      return {
        allow: false,
        reason: "Blocked by H8 guardrail: never bypass git hooks with --no-verify.",
      };
    }

    if (/\bgit\s+push\b.*(--force\b|-f\b|\bmain\b)/i.test(cmd)) {
      return {
        allow: false,
        reason:
          "Blocked by H8 guardrail: direct or force pushes to main are forbidden. Open a PR instead.",
      };
    }

    if (
      /\bgh\s+project\s+item-edit\b/i.test(cmd) &&
      (FORBIDDEN_OPTION_IDS.some((id) => cmd.includes(id)) || /\b(Accepted|Done)\b/.test(cmd))
    ) {
      return {
        allow: false,
        reason:
          "Blocked by H8 human-gate guardrail: AI agents may move issues at most to QA (f02ae46d). Only a human may set Accepted or Done.",
      };
    }

    if (/\bgh\s+pr\s+merge\b/i.test(cmd) && process.env.HUMAN_ACCEPTED_PR !== "1") {
      return {
        allow: false,
        reason:
          "Blocked by H8 human-gate guardrail: PRs may only be merged after a human moves the issue from QA to Accepted.",
      };
    }
  }

  if (toolName === "Edit" || toolName === "Write") {
    const targetPath = String(input.file_path ?? input.path ?? "").replace(/\\/g, "/");
    if (
      PROTECTED_FILES.some((re) => re.test(targetPath)) &&
      process.env.ALLOW_PROTECTED_HARNESS_EDIT !== "1"
    ) {
      return {
        allow: false,
        reason:
          `Blocked by H8/H11 guardrail: modifying protected harness file "${targetPath}" ` +
          "requires explicit human approval (never silence or weaken CI, security, or guardrail checks).",
      };
    }
  }

  return { allow: true, reason: "ok" };
}

function main() {
  let raw = "";
  try {
    raw = readFileSync(0, "utf8");
  } catch {
    process.exit(0);
  }
  if (!raw.trim()) process.exit(0);

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const verdict = evaluateToolCall(payload);
  if (!verdict.allow) {
    console.error(verdict.reason);
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
