# AGENTS.md

All AI coding agents working in this repository (Antigravity, Claude Code, Codex, Cursor, GitHub Copilot, and others) **MUST read and follow [`CLAUDE.md`](./CLAUDE.md)** before taking any action.

`CLAUDE.md` is the single source of truth for:

- **Repository layout** and server-authoritative / bot-input architecture invariants
- **Commands** (`npm run dev`, `npm run test`, `npm run check`, `npm run build`, `npm run evals`)
- **Workflow** (issue-first development, `<type>/<issue>-<desc>` branches, Conventional Commits with `Refs #N` and `Co-Authored-By:`, PRs with `Closes #N`)
- **Human gate (`QA` → `Accepted`)**: agents may move issues at most to `QA`; never move issues to `Accepted` or `Done`, and never merge unaccepted PRs
- **Security failure protocol**: fix or justify security findings from `npm audit`, `gitleaks`, and `CodeQL`—never silence or bypass checks
- **Reusable skills**: follow the playbooks in `.claude/skills/*/SKILL.md` (`start-issue`, `open-pr`, `add-game-rule`, `run-evals`)
- **Definition of done** and **Testing** standards

Before opening any pull request, run:

```bash
npm run check
npm run build
```
