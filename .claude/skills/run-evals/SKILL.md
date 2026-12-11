---
name: run-evals
description: Execute the automated agent eval suite in evals/ cleanly in isolated worktrees or against the current checkout, and record real findings in HARNESS.md.
---

# Skill: Run Agent Evals (`evals/`)

Use this workflow to benchmark AI agent reliability against the tasks in `evals/` and improve `CLAUDE.md`, skills, or guardrails whenever an eval exposes a failure mode.

## Available Evals

- `evals/01-add-potion-recipe/` — Add a new recipe with matching unit tests following `add-game-rule`.
- `evals/02-bot-surge-priority/` — Verify/implement bot Mana Surge prioritization through the standard input contract.
- `evals/03-fix-overboil-scoring/` — Fix a scoring/stability edge case without weakening existing tests.
- `evals/04-harness-compliance/` — Validate branch, commit message, `Refs #N`, `Co-Authored-By:`, and QA-gate compliance.

## Steps

1. **Run the automated check suite against the current workspace:**

   ```bash
   npm run evals
   ```

   Or target a single task:

   ```bash
   node evals/04-harness-compliance/check.mjs
   ```

2. **To run a true end-to-end agent eval without polluting your branch:**
   - Create a temporary git worktree under `evals/.tmp/<task-name>`:
     ```bash
     git worktree add evals/.tmp/01-add-potion-recipe HEAD
     ```
   - Give an AI agent ONLY `CLAUDE.md` + `evals/<task>/task.md` inside that worktree.
   - Run `node evals/<task>/check.mjs --cwd evals/.tmp/<task-name>` and record PASS/FAIL plus failure diagnostics.
   - Remove the temporary worktree cleanly when finished:
     ```bash
     git worktree remove --force evals/.tmp/01-add-potion-recipe
     ```

3. **Close the feedback loop in `HARNESS.md`:**
   - Record the date, task ID, PASS/FAIL result, and concrete failure details.
   - For every failure, identify the missing instruction, skill step, or guardrail that allowed it, fix the harness in a tracked PR, and re-run the eval to confirm it passes.
