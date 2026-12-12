#!/usr/bin/env node
// Applies the H5 Repository Ruleset protecting `main` on talal00777/cauldron-crew.
// Run once after the initial bootstrap commit exists on `main`:
//   node scripts/apply-branch-protection.mjs

import { execFileSync } from "node:child_process";

const REPO = process.env.GITHUB_REPOSITORY ?? "talal00777/cauldron-crew";

const rulesetPayload = {
  name: "Protect main (PRs + CI + Security + Guardrails)",
  target: "branch",
  enforcement: "active",
  conditions: {
    ref_name: {
      include: ["~DEFAULT_BRANCH"],
      exclude: [],
    },
  },
  rules: [
    { type: "deletion" },
    { type: "non_fast_forward" },
    {
      type: "pull_request",
      parameters: {
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_approving_review_count: 0,
        required_review_thread_resolution: false,
      },
    },
    {
      type: "required_status_checks",
      parameters: {
        strict_required_status_checks_policy: false,
        do_not_enforce_on_create: false,
        required_status_checks: [
          { context: "check" },
          { context: "dependency-audit" },
          { context: "secret-scan" },
          { context: "pr-hygiene" },
        ],
      },
    },
  ],
};

const raw = execFileSync(
  "gh",
  ["api", "--method", "POST", `repos/${REPO}/rulesets`, "--input", "-"],
  {
    input: JSON.stringify(rulesetPayload),
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  },
);

const created = JSON.parse(raw);
console.log(
  `Created ruleset #${created.id}: "${created.name}" (${created.enforcement}) on ${REPO}`,
);
