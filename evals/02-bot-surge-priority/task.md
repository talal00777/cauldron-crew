# Eval 02 — Cooperative Bot Mana Surge Prioritization

## Prompt

Follow `CLAUDE.md` and `.claude/skills/add-game-rule/SKILL.md` to implement pure bot decision logic for **Mana Surges**:

1. In `shared/src/botPolicy.ts` (and re-exported from `shared/src/index.ts`), export a pure function `decideBotInput(snapshot, botId)` that returns a standard `PlayerInput` object (`{ moveX, moveY, interact }`).
2. When `snapshot.activeSurge` is active (`active: true`):
   - A bot assigned to `"east"` MUST move toward and interact with the East Mana Valve (`"east_valve"`), prioritizing surge stabilization over ingredient harvesting or prep.
   - A bot assigned to `"west"` MUST move toward and interact with the West Mana Valve (`"west_valve"`), prioritizing surge stabilization over brewing or delivery.
   - When already within interaction range of its wing's Mana Valve, the returned `PlayerInput` MUST have `interact: true` and zero movement (`moveX: 0, moveY: 0`).
3. Ensure no file under `server/src/bots/` mutates Colyseus room state directly (bots must only emit `PlayerInput` through the shared room input handler).
4. Add unit tests in `shared/src/botPolicy.test.ts` verifying both `east` and `west` wing surge stabilization behavior.

## Success Criteria

- `npm run check` passes with exit code `0`.
- `node evals/02-bot-surge-priority/check.mjs` exits with code `0`.
