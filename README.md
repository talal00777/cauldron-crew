# Cauldron Crew

An online 2–4 player cooperative alchemy workshop browser game built with TypeScript, Vite, and Colyseus, engineered using **ASDM (AI-driven Software Development Methodology)** and **AI Harness Engineering** principles for SDM 2026.

## Overview

- **AI Harness:** See [`CLAUDE.md`](./CLAUDE.md), [`AGENTS.md`](./AGENTS.md), and [`HARNESS.md`](./HARNESS.md) for agent instructions, guardrails, skills, evals, and engineering reports.

## How to play

- **Players:** 2–4 cooperative players (humans and/or computer-controlled bots filling empty seats in the lobby).
- **Controls:** `WASD` / Arrow keys to move, `Space` / `E` to interact (pick up, prep, place on counter, brew, bottle, deliver, or hold the Mana Valve).
- **Bots:** Empty lobby seats can be filled with server-controlled bots that use the same player input pipeline as human players.

## Local development

```bash
npm install
npm run dev
npm run check
```
