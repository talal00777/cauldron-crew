---
name: start-issue
description: Start work on GitHub issue #N by validating the issue, moving it to In progress on Project #2, and creating the compliant feature branch.
---

# Skill: Start Work on Issue `#N`

Use this workflow whenever starting a new task in `talal00777/cauldron-crew`.

## Preconditions

- Read `CLAUDE.md` first.
- Working tree is clean (`git status --short` is empty) or unrelated changes are stashed.

## Steps

1. **Inspect the issue on GitHub:**

   ```bash
   gh issue view <N> --repo talal00777/cauldron-crew --json number,title,labels,body,state
   ```

   Verify the issue:
   - Is `OPEN`.
   - Has at least one label (`feat`, `fix`, `harness`, `ci`, `test`, `docs`, `chore`, `bot`, `multiplayer`, `ui`, `deploy`, `security`, `evals`).
   - Contains a `"Done when"` checklist (`- [ ] ...`).
     If any requirement is missing, stop and ask the human to refine the issue before writing code.

2. **Ensure local `main` is current:**

   ```bash
   git checkout main
   git pull --ff-only origin main
   ```

3. **Create the compliant issue branch:**
   Pick the branch type matching the issue (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`):

   ```bash
   git checkout -b <type>/<N>-<short-kebab-description>
   ```

   Example: `git checkout -b feat/24-cauldron-brewing-state`.

4. **Move the issue to `In progress` on GitHub Project #2:**
   Find the project item ID (or add the issue if not yet on Project #2) and set `Status` to `In progress`:

   ```bash
   # Project #2 ID: PVT_kwHODmCYtc4Bvary
   # Status Field ID: PVTSSF_lAHODmCYtc4Bvaryzhta_XY
   # In progress Option ID: e4069a63
   gh project item-edit \
     --project-id PVT_kwHODmCYtc4Bvary \
     --id <ITEM_ID> \
     --field-id PVTSSF_lAHODmCYtc4Bvaryzhta_XY \
     --single-select-option-id e4069a63
   ```

5. **Confirm scope & plan:**
   Restate the `"Done when"` criteria and identify which workspace (`shared/`, `server/`, `client/`) and test files (`*.test.ts`) will be touched before editing files.

## Troubleshooting

- **`git pull --ff-only origin main` fails because of uncommitted changes:** Inspect with `git status --short`; commit work on its own issue branch or stash with `git stash push -u` before switching to `main`.
- **Resuming an existing issue branch behind `main`:** Run `git fetch origin main && git rebase origin/main`, resolve any conflicts, and re-run `npm run check` before pushing with `git push --force-with-lease`.
