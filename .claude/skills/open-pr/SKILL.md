---
name: open-pr
description: Verify all checks, commit with Conventional Commits + Refs #N + Co-Authored-By, open a PR matching the template, and move the issue to QA (never Accepted or Done).
---

# Skill: Open a Reviewable Pull Request

Use this workflow when all `"Done when"` criteria for issue `#N` are implemented.

## Steps

1. **Run the full local verification gate:**

   ```bash
   npm run check
   npm run build
   ```

   Do NOT open a PR if lint, formatting, typecheck, tests, or build fail.

2. **Verify branch name and commit format:**
   - Branch MUST match `^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)/\d+-[\w.-]+$`.
   - Every commit MUST follow Conventional Commits, include `Refs #<N>` on its own line in the body, and include a `Co-Authored-By:` trailer:
     ```text
     feat(shared): implement cauldron brew timer

     Refs #24
     Co-Authored-By: Antigravity AI <noreply@antigravity.invalid>
     ```
   - Never use `--no-verify` to bypass `.githooks/commit-msg` or `.githooks/pre-commit`.

3. **Push the feature branch:**

   ```bash
   git push -u origin HEAD
   ```

4. **Create the pull request using `.github/pull_request_template.md`:**
   Ensure the PR body explicitly includes `Closes #<N>`, a concise summary of changes, verification results, and the Human Gate checklist:

   ```bash
   gh pr create --repo talal00777/cauldron-crew --base main --title "<type>(<scope>): <summary>" --body-file <pr-body.md>
   ```

5. **Watch CI, Security, and Guardrails checks:**

   ```bash
   gh pr checks --watch
   ```

   If any check fails (including `npm audit`, `gitleaks`, or `CodeQL`), fix the underlying issue per `CLAUDE.md` — never silence or weaken checks.

6. **Move the issue to `QA` on GitHub Project #2 (STOP HERE):**
   ```bash
   # QA Option ID: f02ae46d
   gh project item-edit \
     --project-id PVT_kwHODmCYtc4Bvary \
     --id <ITEM_ID> \
     --field-id PVTSSF_lAHODmCYtc4Bvaryzhta_XY \
     --single-select-option-id f02ae46d
   ```

## Hard Stop — Human Gate

**NEVER** move the issue to `Accepted` (`d215e77e`) or `Done` (`2d0fa787`), and **NEVER** merge the PR. Report the PR URL and verification summary to the human reviewer so they can inspect the work and move `QA` → `Accepted`.

## Troubleshooting & Recovery

- **Formatting or lint failure (`CI / check`):** Run `npm run format`, inspect `eslint` errors, fix them in a new commit referencing `Refs #<N>`, and push again.
- **PR shows merge conflicts after another PR merges to `main`:**
  ```bash
  git fetch origin main
  git rebase origin/main
  # Resolve conflicted files, then stage and continue:
  git add <resolved-files>
  git rebase --continue
  npm run check && npm run build
  git push --force-with-lease
  ```
- **Guardrail failure (`pr-hygiene`):** Confirm the branch matches `<type>/<N>-<slug>`, every commit includes `Refs #<N>` on its own line, and the PR body includes `Closes #<N>`.
- **Security check failure (`dependency-audit`, `secret-scan`, `codeql`):** Inspect logs with `gh run view <run-id> --log-failed`. If a real finding appears, fix the root cause or justify a narrow exception in the PR for human approval (never silence checks). Only re-run (`gh run rerun <run-id> --failed`) for verified transient network errors (e.g., npm registry TLS disconnect).
