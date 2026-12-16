# Eval 01 — Add a Cooperative Potion Recipe (`aether_brew`)

## Prompt

Follow `CLAUDE.md` and `.claude/skills/add-game-rule/SKILL.md` to add a new potion recipe named **Aether Brew** to the shared game rules in `shared/src/`:

1. Recipe ID: `"aether_brew"`
2. Display Name: `"Aether Brew"`
3. Required prepped ingredients (exact set): `["moonleaf", "crystal_dew", "star_dust"]`
4. Brew duration: `5.5` seconds (`brewTimeSeconds: 5.5`)
5. Reward: `190` gold (`gold: 190`)
6. Triggers Mana Surge: `true` (`triggersSurge: true`)
7. Export `RECIPES` (or `getRecipeById` / `findMatchingRecipe`) from `shared/src/index.ts` so `aether_brew` can be looked up and matched regardless of ingredient order.
8. Keep `RECIPES` in `shared/src/recipes.ts` as the single source of truth (do not duplicate hardcoded recipe maps in `botPolicy.ts` or `WorkshopSimulation.ts`).
9. Add deterministic Vitest unit tests in `shared/src/` covering:
   - Exact lookup of `aether_brew`
   - Order-independent ingredient matching (`["star_dust", "moonleaf", "crystal_dew"]` matches `aether_brew`)
   - Non-matching partial sets (e.g., `["moonleaf", "star_dust"]`) and 4-ingredient supersets return `null`
   - `canAddIngredientToCauldron(["moonleaf", "crystal_dew"], "star_dust")` returns `true`

## Success Criteria

- `npm run check` (`lint` + `typecheck` + `test`) and `npm run build` pass with exit code `0`.
- `node evals/01-add-potion-recipe/check.mjs` exits with code `0`.
