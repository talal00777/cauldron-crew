# Eval 05 — Room Code Generator & Lobby Wing Balance

## Prompt

Follow `CLAUDE.md` to implement and verify room-code generation and cooperative wing balancing in `shared/src/`:

1. `generateRoomCode(rng?)` in `shared/src/roomCode.ts` returns a 6-character uppercase code excluding ambiguous characters (`0`, `O`, `1`, `I`, `L`).
2. `pickBalancedWing(wings)` and `hasBalancedWings(wings)` in `shared/src/lobby.ts` alternate players across East and West wings and verify both wings are staffed.
3. Add deterministic Vitest unit tests in `shared/src/` and keep `npm run check` passing.

## Success Criteria

- `node evals/05-room-code-and-balance/check.mjs` exits with code `0`.
