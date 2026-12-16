#!/usr/bin/env node
// Validates a commit message against Conventional Commits and Refs #N rules (H8).
// Usage:
//   node scripts/check-commit-msg.mjs <path-to-commit-msg-file>
//   node scripts/check-commit-msg.mjs --text "<commit message>" [--allow-no-ref]

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const CONVENTIONAL_HEADER =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([\w./-]+\))?!?: \S/;
export const ISSUE_REF_LINE = /(^|\n)\s*(refs|closes|fixes|resolves)\s+#\d+\b/i;

export function validateCommitMessage(raw, { allowNoRef = false } = {}) {
  const cleaned = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .join("\n")
    .trim();

  const errors = [];
  if (!cleaned) {
    return { ok: false, errors: ["Commit message is empty."] };
  }

  const lines = cleaned.split("\n");
  const header = lines[0] ?? "";

  // Allow GitHub-generated merge commits ("Merge pull request #...", "Merge branch ...")
  if (/^Merge (pull request #\d+|branch |remote-tracking branch )/i.test(header)) {
    return { ok: true, errors: [] };
  }

  if (!CONVENTIONAL_HEADER.test(header)) {
    errors.push(
      `Header does not match Conventional Commits (<type>(<scope>): <summary>): "${header}"`,
    );
  }

  if (header.length > 100) {
    errors.push(`Header exceeds 100 characters (${header.length}).`);
  }

  if (!allowNoRef && !ISSUE_REF_LINE.test(cleaned)) {
    errors.push('Commit body must include an issue reference on its own line (e.g., "Refs #12").');
  }

  return { ok: errors.length === 0, errors };
}

function main(argv) {
  const allowNoRef = argv.includes("--allow-no-ref") || process.env.ALLOW_NO_REF === "1";
  const textIdx = argv.indexOf("--text");

  let message = "";
  if (textIdx >= 0) {
    message = argv[textIdx + 1] ?? "";
  } else {
    const filePath = argv.find((a) => !a.startsWith("--"));
    if (!filePath) {
      console.error("Usage: node scripts/check-commit-msg.mjs <file> | --text <message>");
      process.exit(2);
    }
    message = readFileSync(filePath, "utf8");
  }

  const result = validateCommitMessage(message, { allowNoRef });
  if (!result.ok) {
    console.error("ERROR [H8 commit-msg guardrail]: Commit rejected:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    console.error("\nExpected format:");
    console.error("  feat(shared): add potion recipe matching");
    console.error("");
    console.error("  Refs #12");
    console.error("  Co-Authored-By: Antigravity AI <noreply@antigravity.invalid>");
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2));
}
