# CLAUDE.md — Cauldron Crew AI Engineering Harness

This file is the single source of truth for AI coding agents and human contributors working in **`talal00777/cauldron-crew`**. Read this file completely before making changes.

## Repository layout

Cauldron Crew is an npm workspaces TypeScript monorepo implementing a 2–4 player real-time cooperative alchemy workshop game plus its ASDM AI harness:

```
.
├── CLAUDE.md                        # Single source of truth for agents & humans (H1)
├── AGENTS.md                        # Entry point pointing non-Claude agents here (H2)
├── HARNESS.md                       # Harness report, eval outcomes, real catch links (H10)
├── README.md                        # Live URL, How to play, controls, bots, local setup
├── package.json                     # Root workspace & one-command scripts (H3)
├── tsconfig.base.json               # Shared strict TypeScript compiler configuration
├── eslint.config.mjs                # Flat ESLint + TypeScript-ESLint + Prettier config
├── vitest.config.ts                 # Root Vitest runner across shared/server/client
├── commitlint.config.mjs            # Conventional Commits + Refs #N rules (H8)
├── .githooks/                       # Local git hooks: pre-commit & commit-msg (H8)
├── .claude/
│   ├── settings.json                # PreToolUse agent safety hooks (H8)
│   └── skills/                      # Reusable agent skills (H7):
│       ├── start-issue/SKILL.md
│       ├── open-pr/SKILL.md
│       ├── add-game-rule/SKILL.md
│       └── run-evals/SKILL.md
├── .github/
│   ├── ISSUE_TEMPLATE/              # Feature, bug, and harness issue forms (H6)
│   ├── pull_request_template.md     # Standard PR template with Closes #N & QA gate (H6)
│   └── workflows/
│       ├── ci.yml                   # check + build on PRs and main (H4)
│       ├── security.yml             # npm audit + gitleaks + CodeQL on PRs and main (H11)
│       ├── guardrails.yml           # Branch name, commits, Refs #N, Closes #N (H8)
│       └── qa-gate.yml              # Optional CI check enforcing QA -> Accepted on PRs (H8)
├── evals/                           # Automated agent evaluation tasks (H9)
│   ├── 01-add-potion-recipe/        # task.md + check.mjs
│   ├── 02-bot-surge-priority/       # task.md + check.mjs
│   ├── 03-fix-overboil-scoring/     # task.md + check.mjs
│   ├── 04-harness-compliance/       # task.md + check.mjs
│   ├── 05-room-code-and-balance/    # task.md + check.mjs
│   └── 06-server-security-and-health/ # task.md + check.mjs
├── scripts/
│   ├── setup-hooks.mjs              # Installs .githooks via git config core.hooksPath
│   ├── check-commit-msg.mjs         # Validates Conventional Commits + Refs #N
│   ├── check-doc-links.mjs          # Verifies relative markdown links in top-level docs
│   ├── claude-guard.mjs             # Claude Code PreToolUse safety hook
│   ├── check-qa-gate.mjs            # Verifies an issue is Accepted on Project #2
│   ├── test-hooks.mjs               # Negative & positive smoke tests for local guardrails
│   └── run-evals.mjs                # Runs eval check scripts and prints summary table
├── shared/                          # Pure game rules, constants, recipes, bot policy + tests
│   └── src/
├── server/                          # Colyseus room, Express /health, BotController + tests
│   └── src/
└── client/                          # Vite + TypeScript Canvas renderer, HUD, Colyseus SDK
    └── src/
```

### Architecture invariants (never violate)

- **Server-authoritative state:** All game state mutations happen in `server/` using pure rules from `shared/`. Clients only send player inputs (`moveX`, `moveY`, `interact`).
- **Bots follow the exact human input contract:** Bot logic in `server/src/bots/` and `shared/src/botPolicy.ts` MUST submit standard player inputs through the same room input handler as human clients—never mutate Colyseus room state directly.
- **Health endpoint:** `GET /health` on the production Express/Colyseus server MUST always return HTTP `200` with JSON `{ "status": "ok", ... }`.
- **Single source of truth for recipes:** `RECIPES` in `shared/src/recipes.ts` is the sole canonical recipe registry. Never duplicate hardcoded recipe IDs or ingredient maps in `shared/src/botPolicy.ts`, `server/src/WorkshopSimulation.ts`, or elsewhere—always call `getRecipeById`, `findMatchingRecipe`, `canAddIngredientToCauldron`, or `pickNextOrderRecipe` from `@cauldron-crew/shared`.

## Commands

Run all commands from the repository root:

| Command                            | Purpose                                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm install`                      | Install all workspace dependencies and configure `.githooks` via `prepare`                    |
| `npm run dev`                      | Start the Colyseus/Express server (`:2567`) and Vite client (`:5173`) concurrently            |
| `npm run test`                     | Run all Vitest unit and integration tests once (`shared/`, `server/`, `client/`)              |
| `npm run test:watch`               | Run Vitest in watch mode during local development                                             |
| `npm run lint`                     | Run ESLint and Prettier format check across the entire repository                             |
| `npm run format`                   | Auto-format code with Prettier                                                                |
| `npm run typecheck`                | Build `@cauldron-crew/shared` declarations and strict-typecheck `shared`, `server`, `client`  |
| `npm run build`                    | Production build of `shared`, `client` (Vite bundle), and `server`                            |
| `npm run check`                    | **One-command verification gate:** runs `lint` + `typecheck` + `test`                         |
| `npm run test:hooks`               | Run positive and negative smoke tests against local commit-msg and safety-guard scripts       |
| `node scripts/check-doc-links.mjs` | Verify all relative markdown links in `README.md`, `CLAUDE.md`, `AGENTS.md`, and `HARNESS.md` |
| `npm run evals`                    | Run all automated agent eval checks under `evals/*/check.mjs`                                 |
| `npm run check:qa-gate -- <issue>` | Check whether GitHub Project #2 shows issue `#<issue>` as `Accepted`                          |

## Workflow

Every change follows the ASDM issue-driven workflow tracked on **GitHub Project #2** (`Cauldron Crew — ASDM Harness Board`, URL: `https://github.com/users/talal00777/projects/2`, Project ID: `PVT_kwHODmCYtc4Bvary`, Status Field ID: `PVTSSF_lAHODmCYtc4Bvaryzhta_XY`).

1. **Issue first:** Never write code without an open GitHub issue containing at least one label, a clear goal, and a `"Done when"` checklist (`- [ ] ...`). Add every issue to Project #2.
2. **Branch naming:** Create one branch per issue from up-to-date `main`:
   `<type>/<issue-number>-<short-description>`
   Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
   Example: `feat/24-cauldron-brewing-state`.
   Never commit directly to `main` (enforced by `.githooks/pre-commit`, `.claude/settings.json`, and GitHub branch rulesets).
3. **Move to `In progress`:** When work starts on an issue, move its Project #2 status to `In progress` (option ID `e4069a63`). Use the `start-issue` skill (`.claude/skills/start-issue/SKILL.md`).
4. **Commits:** Every commit MUST follow **Conventional Commits** (`<type>(<scope>): <summary>`), include `Refs #<issue-number>` on its own line in the commit body, and include a `Co-Authored-By:` trailer when an AI agent authored or co-authored the work:
   ```text
   feat(shared): add potion recipe matching rules

   Refs #24
   Co-Authored-By: Antigravity AI <noreply@antigravity.invalid>
   ```
   Local `.githooks/commit-msg` and CI `guardrails.yml` reject non-compliant commits.
5. **Pull requests:** Open one PR per issue targeting `main`, fill out `.github/pull_request_template.md`, include `Closes #<issue-number>` in the description, and verify all CI, security, and guardrail checks pass. Use the `open-pr` skill (`.claude/skills/open-pr/SKILL.md`).

### The human gate: QA → Accepted

The Project #2 `Status` column enforces a strict boundary between AI agents and human approval:

| Status                 | Option ID  | Who moves an issue here                                               |
| ---------------------- | ---------- | --------------------------------------------------------------------- |
| `Backlog`              | `d177aae4` | Human (planning)                                                      |
| `Ready to development` | `e0552bf4` | Human (scoped & prioritized)                                          |
| `In progress`          | `e4069a63` | Agent or human when work starts                                       |
| `QA`                   | `f02ae46d` | **Agent**, when the PR is open and CI is green ("done, please check") |
| `Accepted`             | `d215e77e` | **ONLY a human**, after reviewing code, tests, and behavior           |
| `Done`                 | `2d0fa787` | **ONLY after the PR is merged** (once Accepted)                       |

**Mandatory agent rule:** AI agents may move an issue at most to **`QA`**. AI agents MUST NEVER set an issue to **`Accepted`** or **`Done`**, and MUST NEVER merge a pull request unless a human has already moved the linked issue to **`Accepted`** (verified by `npm run check:qa-gate -- <issue>`).

### Handling security check failures (H11)

Every pull request runs `.github/workflows/security.yml` (`npm audit --audit-level=high`, `gitleaks`, and `CodeQL`). When any security check fails:

- **Fix the root cause:** Upgrade/replace vulnerable packages, remove leaked secrets immediately (and rotate them if real), or remediate CodeQL security findings.
- **Never silence or bypass checks:** Agents MUST NEVER disable a security workflow, raise the audit threshold above `high`, add blanket `.gitleaksignore` rules, or push `--no-verify` to bypass hooks.
- **Justify exceptions explicitly:** If a reported finding is a verified false positive or unpatched dev-only transitive issue with no exploit path, document the exact CVE/rule, why it is non-exploitable, and a remediation plan in the PR description for **human approval** before making any narrow allowlist change.

## Definition of done

A task is ready to move to **`QA`** (never `Accepted`) only when ALL of the following are true:

- [ ] Every item in the linked GitHub issue's `"Done when"` checklist is satisfied.
- [ ] `npm run check` (`lint` + `typecheck` + `test`) and `npm run build` exit with code `0` locally.
- [ ] New or changed game rules in `shared/` have deterministic Vitest tests covering happy paths and edge cases.
- [ ] All commits follow Conventional Commits, include `Refs #<issue>` on its own line, and retain `Co-Authored-By:`.
- [ ] Pull request targets `main` from `<type>/<issue>-<short-description>`, includes `Closes #<issue>`, and completes the PR template.
- [ ] All GitHub Actions checks (`CI`, `Security`, `Guardrails`) are green on the PR.
- [ ] Project #2 status is updated to **`QA`**, awaiting human review to move to **`Accepted`** and merge to **`Done`**.

## Testing

- **Test runner:** Vitest (`vitest.config.ts`), executed via `npm run test` or as part of `npm run check`.
- **Test locations:**
  - `shared/src/*.test.ts` — pure deterministic unit tests for game rules (recipes, stations, pass-through counter, scoring, Mana Surges, win/lose conditions, input validation, and pure bot policy). Keep tests fast (< 50 ms each) with zero network or timer flakiness.
  - `server/src/*.test.ts` — server endpoint tests (`GET /health`) and Colyseus room/bot integration tests verifying that bots emit standard inputs through the same handler as humans.
  - `client/src/*.test.ts` — pure client helper tests (URL room-code parsing, HUD formatting, interpolation).
- **Agent evals vs unit tests:** `evals/` is intentionally excluded from `vitest.config.ts`. Evals are benchmark tasks run via `npm run evals` to test the AI harness itself, not product unit tests.
- **Isolated eval worktree exemption:** When running a benchmark task inside a temporary detached git worktree under `evals/.tmp/<task>` (per `.claude/skills/run-evals/SKILL.md`), do **not** open a GitHub issue, move Project #2 statuses, commit, or push branches—edit only the files needed for the task inside the worktree, verify with the task's `check.mjs`, and remove the worktree afterward.
- **Never weaken tests:** When a test fails, fix the implementation or update an outdated expectation only if the issue explicitly changes the specification. Never delete, `.skip`, or loosen assertions to make CI pass.
