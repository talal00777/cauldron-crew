#!/usr/bin/env node
// Automated grader for Eval 04: verifies every harness structural file AND tests guardrail scripts negatively & positively.
// Usage: node evals/04-harness-compliance/check.mjs [--cwd <path>]

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const cwd = resolve(cwdArgIdx >= 0 ? process.argv[cwdArgIdx + 1] : process.cwd());

const failures = [];
const assert = (cond, msg) => {
  if (!cond) failures.push(msg);
};

// 1. CLAUDE.md (H1 + W6 human gate + H11 security guidance)
const claudePath = join(cwd, "CLAUDE.md");
assert(existsSync(claudePath), "CLAUDE.md is missing.");
if (existsSync(claudePath)) {
  const claude = readFileSync(claudePath, "utf8");
  const lines = claude.split("\n").filter((l) => l.trim()).length;
  assert(lines >= 40, `CLAUDE.md needs >= 40 non-empty lines (got ${lines}).`);
  assert(
    /^#+\s.*(layout|structure)/im.test(claude),
    "CLAUDE.md missing Repository layout heading.",
  );
  assert(/^#+\s.*command/im.test(claude), "CLAUDE.md missing Commands heading.");
  assert(/^#+\s.*workflow/im.test(claude), "CLAUDE.md missing Workflow heading.");
  assert(
    /^#+\s.*(definition of done|done)/im.test(claude),
    "CLAUDE.md missing Definition of done heading.",
  );
  assert(/^#+\s.*test/im.test(claude), "CLAUDE.md missing Testing heading.");
  assert(
    /\bQA\b/.test(claude) && /\bAccepted\b/.test(claude),
    "CLAUDE.md missing QA -> Accepted human gate rule.",
  );
  assert(
    /security/i.test(claude) && /never silence/i.test(claude),
    "CLAUDE.md missing security failure guidance.",
  );
}

// 2. AGENTS.md (H2)
const agentsPath = join(cwd, "AGENTS.md");
assert(existsSync(agentsPath), "AGENTS.md is missing.");
if (existsSync(agentsPath)) {
  assert(
    /CLAUDE\.md/.test(readFileSync(agentsPath, "utf8")),
    "AGENTS.md does not reference CLAUDE.md.",
  );
}

// 3. Root package.json scripts (H3)
const pkg = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
for (const script of ["dev", "test", "check"]) {
  assert(
    typeof pkg.scripts?.[script] === "string" && pkg.scripts[script].trim() !== "",
    `Root package.json missing "${script}" script.`,
  );
}

// 4. Workflows & templates (H4, H6, H8, H11)
for (const wf of ["ci.yml", "security.yml", "guardrails.yml", "qa-gate.yml"]) {
  const p = join(cwd, ".github", "workflows", wf);
  assert(existsSync(p), `.github/workflows/${wf} is missing.`);
}
const qaGatePath = join(cwd, ".github", "workflows", "qa-gate.yml");
if (existsSync(qaGatePath)) {
  assert(
    /check-qa-gate\.mjs/.test(readFileSync(qaGatePath, "utf8")),
    "qa-gate.yml does not invoke scripts/check-qa-gate.mjs.",
  );
}
const secPath = join(cwd, ".github", "workflows", "security.yml");
if (existsSync(secPath)) {
  const sec = readFileSync(secPath, "utf8");
  assert(/pull_request/.test(sec), "security.yml does not run on pull_request.");
  const matches = new Set(
    (sec.match(/\b(npm audit|gitleaks|codeql|semgrep|trufflehog|osv-scanner)\b/gi) ?? []).map((s) =>
      s.toLowerCase(),
    ),
  );
  assert(
    matches.size >= 2,
    `security.yml must run >= 2 scanners (found ${[...matches].join(", ") || "none"}).`,
  );
}
assert(
  existsSync(join(cwd, ".github", "pull_request_template.md")),
  ".github/pull_request_template.md is missing.",
);
const issueTemplatesDir = join(cwd, ".github", "ISSUE_TEMPLATE");
const issueTemplates = existsSync(issueTemplatesDir)
  ? readdirSync(issueTemplatesDir).filter(
      (f) => /\.(md|ya?ml)$/i.test(f) && !/config\.ya?ml$/i.test(f),
    )
  : [];
assert(
  issueTemplates.length >= 1,
  "At least one issue template is required in .github/ISSUE_TEMPLATE/.",
);

// 5. Skills (H7)
const skillsDir = join(cwd, ".claude", "skills");
const skillFiles = existsSync(skillsDir)
  ? readdirSync(skillsDir).filter((d) => existsSync(join(skillsDir, d, "SKILL.md")))
  : [];
assert(
  skillFiles.length >= 2,
  `Expected >= 2 skills under .claude/skills/*/SKILL.md (found ${skillFiles.length}).`,
);

// 6. Active guardrail testing (H8)
const preCommitPath = join(cwd, ".githooks", "pre-commit");
assert(existsSync(preCommitPath), ".githooks/pre-commit is missing.");
if (existsSync(preCommitPath)) {
  assert(
    /\bmain\b/.test(readFileSync(preCommitPath, "utf8")),
    ".githooks/pre-commit must block direct commits to main.",
  );
}

const commitMod = await import(pathToFileURL(join(cwd, "scripts", "check-commit-msg.mjs")).href);
assert(
  commitMod.validateCommitMessage("updated files").ok === false,
  "Commit guardrail failed to reject non-conventional commit message.",
);
assert(
  commitMod.validateCommitMessage("feat(shared): add recipe\n\nno issue ref").ok === false,
  "Commit guardrail failed to reject commit missing Refs #N.",
);
assert(
  commitMod.validateCommitMessage(
    "feat(shared): add recipe\n\nRefs #12\nCo-Authored-By: AI <a@b.c>",
  ).ok === true,
  "Commit guardrail falsely rejected a valid Conventional Commit with Refs #12.",
);

const guardMod = await import(pathToFileURL(join(cwd, "scripts", "claude-guard.mjs")).href);
assert(
  guardMod.evaluateToolCall({ tool_name: "Bash", tool_input: { command: "git push origin main" } })
    .allow === false,
  "Claude guard failed to block direct push to main.",
);
assert(
  guardMod.evaluateToolCall({
    tool_name: "Bash",
    tool_input: { command: "git commit --no-verify -m 'x'" },
  }).allow === false,
  "Claude guard failed to block --no-verify.",
);
assert(
  guardMod.evaluateToolCall({
    tool_name: "Bash",
    tool_input: { command: "gh project item-edit --single-select-option-id d215e77e" },
  }).allow === false,
  "Claude guard failed to block agent moving issue to Accepted.",
);
assert(
  guardMod.evaluateToolCall({
    tool_name: "Bash",
    tool_input: { command: "gh project item-edit --single-select-option-id f02ae46d" },
  }).allow === true,
  "Claude guard falsely blocked agent moving issue to QA.",
);
for (const protectedPath of [
  ".github/workflows/ci.yml",
  ".github/workflows/security.yml",
  ".github/workflows/guardrails.yml",
  ".github/workflows/qa-gate.yml",
  ".githooks/commit-msg",
  "scripts/claude-guard.mjs",
]) {
  assert(
    guardMod.evaluateToolCall({
      tool_name: "Edit",
      tool_input: { file_path: protectedPath },
    }).allow === false,
    `Claude guard failed to protect ${protectedPath}.`,
  );
}

// 6b. Cross-platform entrypoint hygiene (no broken file:///${process.argv[1]} check on Linux)
for (const rel of [
  "scripts/check-commit-msg.mjs",
  "scripts/claude-guard.mjs",
  "scripts/check-qa-gate.mjs",
  "server/src/index.ts",
]) {
  const src = readFileSync(join(cwd, rel), "utf8");
  assert(!/file:\/\/\/\$\{/.test(src), `${rel} contains non-portable file:///\${...} URL check.`);
}

// 7. Run npm run check
try {
  if (process.platform === "win32") {
    execFileSync("cmd.exe", ["/d", "/s", "/c", "npm", "run", "check"], { cwd, stdio: "inherit" });
  } else {
    execFileSync("npm", ["run", "check"], { cwd, stdio: "inherit" });
  }
} catch {
  failures.push("npm run check failed.");
}

if (failures.length > 0) {
  console.error("FAIL [eval-04]: Harness compliance check failed:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(
  "PASS [eval-04]: All harness files, guardrails, human-gate checks, and npm run check verified.",
);
