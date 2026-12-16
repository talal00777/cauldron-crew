#!/usr/bin/env node
// Smoke-tests commit-msg and Claude PreToolUse guardrails with negative and positive cases.

import { validateCommitMessage } from "./check-commit-msg.mjs";
import { evaluateToolCall } from "./claude-guard.mjs";

const checks = [
  [validateCommitMessage("bad message").ok === false, "rejects non-conventional commit"],
  [validateCommitMessage("feat: missing ref").ok === false, "rejects commit without Refs #N"],
  [validateCommitMessage("feat(shared): ok\n\nRefs #1").ok === true, "accepts valid commit"],
  [
    evaluateToolCall({ tool_name: "Bash", tool_input: { command: "git push origin main" } })
      .allow === false,
    "blocks direct push to main",
  ],
  [
    evaluateToolCall({
      tool_name: "Bash",
      tool_input: { command: "gh project item-edit --single-select-option-id d215e77e" },
    }).allow === false,
    "blocks agent moving issue to Accepted",
  ],
  [
    evaluateToolCall({
      tool_name: "Bash",
      tool_input: { command: "gh project item-edit --single-select-option-id f02ae46d" },
    }).allow === true,
    "allows agent moving issue to QA",
  ],
];

const failed = checks.filter(([ok]) => !ok);
if (failed.length > 0) {
  console.error(
    "Hook smoke tests failed:",
    failed.map(([, label]) => label),
  );
  process.exit(1);
}
console.log(`PASS: ${checks.length}/${checks.length} guardrail hook smoke tests passed.`);
