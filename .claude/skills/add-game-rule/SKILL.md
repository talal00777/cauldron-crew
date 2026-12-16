---
name: add-game-rule
description: Implement a pure cooperative game rule in shared/ with deterministic Vitest unit tests, wire it into server/ (and bots if applicable), and keep client/ read-only on state.
---

# Skill: Add or Modify a Game Rule

Use this workflow for any gameplay mechanic (recipes, stations, pass-through counter, Mana Surges, scoring, win/lose conditions, or bot decision heuristics).

## Architecture Rules

1. **Pure rules live in `shared/src/`:** Game state transitions, recipe matching, scoring, and bot decision policies MUST be pure TypeScript functions taking plain inputs/snapshots and returning deterministic results (no `Date.now()`, no `Math.random()` without injected seed/RNG, no DOM or Colyseus imports).
2. **Server-authoritative enforcement:** `server/src/` applies the pure rules inside the Colyseus simulation tick (`SERVER_TICK_RATE_HZ = 20`) and updates synchronized state.
3. **Bots use the human input contract:** If a rule introduces a new interactive action or priority (such as holding a Mana Valve during a Surge), update `shared/src/botPolicy.ts` so `server/src/bots/` emits standard `PlayerInput` commands—never mutate room state directly from bot code.
4. **Client displays state and emits input only:** `client/src/` renders the synced state and forwards player inputs without duplicating authoritative physics or scoring logic.
5. **Single source of truth for recipes:** Define or modify recipes only in `RECIPES` (`shared/src/recipes.ts`). Bots (`shared/src/botPolicy.ts`) and order spawning (`server/src/WorkshopSimulation.ts` via `pickNextOrderRecipe`) derive from `RECIPES` dynamically—never add a second hardcoded recipe list.

## Steps

1. **Write failing unit tests first (`shared/src/<rule>.test.ts`):**
   - Cover at least: nominal cooperative flow, boundary/timer edge cases, invalid/out-of-bounds inputs, and multi-player interdependence behavior.
2. **Implement the pure rule in `shared/src/<rule>.ts` and export it from `shared/src/index.ts`.**
3. **Wire the rule into `server/src/`** and add or update an integration test in `server/src/*.test.ts` if room protocol or bot actions changed.
4. **Update `client/src/` visuals/HUD and `README.md` ("How to play")** if player controls, HUD indicators, or visible mechanics changed.
5. **Verify everything with one command:**
   ```bash
   npm run check
   npm run build
   ```

## Troubleshooting

- **`server/` or `client/` does not see a newly exported `shared/` symbol:** Rebuild shared declarations first with `npm run build -w shared` (also executed automatically by `npm run typecheck`).
- **Recipe-subset or cauldron upgrade test fails:** Check `canAddIngredientToCauldron` and `shared/src/workshop.ts` so valid superset ingredients can still be added while the cauldron is brewing a shorter matching recipe.
