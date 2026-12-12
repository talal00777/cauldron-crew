# Eval 03 — Stability Clamping & Streak Scoring Rules

## Prompt

Follow `CLAUDE.md` and `.claude/skills/add-game-rule/SKILL.md` to implement pure, deterministic workshop scoring and overboil penalty rules in `shared/src/` (exported from `shared/src/index.ts`):

1. `applyOverboilPenalty(state)` where `state` has `{ gold: number, stability: number, maxStability: number, streak: number }`:
   - Decrements `stability` by `1`, clamped so `stability` NEVER drops below `0`.
   - Resets `streak` to `0`.
   - Does not mutate the input `state` object (returns a new object).
2. `applyOrderSuccess(state, baseGold)` where `state` has `{ gold: number, stability: number, maxStability: number, streak: number }`:
   - Increments `streak` by `1`.
   - Calculates a bounded streak bonus: `Math.min(streak - 1, 5) * 15` (so 1st order = +0, 2nd = +15, ..., 6th+ = +75 max).
   - Adds `baseGold + streakBonus` to `gold`.
   - Does not mutate the input `state` object.
3. Add deterministic Vitest unit tests in `shared/src/` covering stability floor clamping at `0`, streak reset on overboil, streak bonus cap, and immutability.

## Success Criteria

- `npm run check` passes with exit code `0`.
- `node evals/03-fix-overboil-scoring/check.mjs` exits with code `0`.
