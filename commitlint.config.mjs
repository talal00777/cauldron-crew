// Commitlint configuration enforcing Conventional Commits and issue references (H8).
// Mirrors the rules enforced locally in .githooks/commit-msg and in .github/workflows/guardrails.yml.

export const ALLOWED_TYPES = [
  "feat",
  "fix",
  "docs",
  "style",
  "refactor",
  "perf",
  "test",
  "build",
  "ci",
  "chore",
  "revert",
];

export default {
  rules: {
    "type-enum": [2, "always", ALLOWED_TYPES],
    "type-empty": [2, "never"],
    "subject-empty": [2, "never"],
    "header-max-length": [2, "always", 100],
    "references-empty": [2, "never"],
  },
  parserPreset: {
    parserOpts: {
      issuePrefixes: ["Refs #", "Closes #", "Fixes #", "Resolves #"],
    },
  },
};
