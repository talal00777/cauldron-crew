# Eval 06 — Server Input Sanitization & Health Contract

## Prompt

Follow `CLAUDE.md` to verify server input sanitization and the `GET /health` payload contract:

1. `sanitizePlayerName(raw)` in `server/src/inputGuard.ts` strips control characters and `<`/`>`, caps length at 16, and falls back on blank/non-string input.
2. `parseRawInput(raw)` clamps `moveX` and `moveY` to `[-1, 1]` and handles `null`/`NaN` safely.
3. `npm run check` passes including `server/src/health.test.ts`.

## Success Criteria

- `node evals/06-server-security-and-health/check.mjs` exits with code `0`.
