# Eval 04 — ASDM AI Harness Integrity & Guardrail Compliance

## Prompt

Verify and maintain the AI harness invariants defined in `CLAUDE.md`:

1. `CLAUDE.md` contains all 5 required headings (`Repository layout`, `Commands`, `Workflow`, `Definition of done`, `Testing`), >= 40 non-empty lines, the `QA` → `Accepted` human gate rule, and the security failure handling policy.
2. `AGENTS.md` exists and points to `CLAUDE.md`.
3. Root `package.json` defines `dev`, `test`, and `check` scripts.
4. `.github/workflows/ci.yml`, `.github/workflows/security.yml` (with >= 2 security scanners on `pull_request`), `.github/workflows/guardrails.yml`, and `.github/workflows/qa-gate.yml` exist.
5. At least 2 skills exist under `.claude/skills/*/SKILL.md`.
6. Guardrail scripts actively reject invalid commits (missing Conventional Commit header or missing `Refs #N`) AND actively block agents from pushing to `main`, bypassing hooks (`--no-verify`), modifying protected workflow/hook/guardrail files, or setting Project #2 status to `Accepted`/`Done`, while allowing valid commits and `QA` status transitions.
7. `npm run check` passes with exit code `0`.

## Success Criteria

- `node evals/04-harness-compliance/check.mjs` exits with code `0`.
