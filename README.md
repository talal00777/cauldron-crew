# Cauldron Crew

An online 2–4 player cooperative alchemy workshop browser game built with TypeScript, Vite, and Colyseus. One team runs the **East Wing** (gather and prep) while the other runs the **West Wing** (brew, bottle, and deliver), separated by a shared 3-slot **Pass-Through Counter**.

## Overview

- **Play online:** https://cauldron-crew.onrender.com/
- **Architecture:** Server-authoritative simulation (`20 Hz` tick) using pure shared rules in [`shared/`](./shared/), Colyseus + Express in [`server/`](./server/), and a Vite + HTML5 Canvas client in [`client/`](./client/). Clients send only `{ moveX, moveY, interact }`.
- **AI Harness:** See [`CLAUDE.md`](./CLAUDE.md), [`AGENTS.md`](./AGENTS.md), and [`HARNESS.md`](./HARNESS.md) for instructions, automated guardrails, agent skills, evals, and engineering reports.

## How to play

- **Players:** 2–4 cooperative players (at least one in the **East Wing** and one in the **West Wing**). Empty seats can be filled with computer-controlled **bots** so you can solo-test or team up with fewer people.
- **Objective:** Earn **500 gold** by completing active potion orders before the **3:00** timer runs out, without letting **Stability** drop to **0** (starts at **5**; expired orders and unstabilized Mana Surges cost Stability and reset your streak).
- **Round loop:** Create/join a room in the **Lobby** → **Start Round** → **Victory** or **Defeat** → **Play Again** (returns everyone to the lobby).

### Creating or joining a room

1. Enter a display name and click **Create Room** to start a lobby with a 6-character room code.
2. Share the code or click **Copy Invite Link** (copies a `?room=<CODE>` link). Friends paste the code and click **Join Room**, or open the invite link directly.
3. Click **Swap Wing (East/West)** to switch sides before the host clicks **Start Round**.

### Controls

| Action                                                                   | Keys             |
| ------------------------------------------------------------------------ | ---------------- |
| Move                                                                     | `WASD` or Arrows |
| Interact (pick up, prep, counter, brew, bottle, deliver, trash, or hold) | `Space` or `E`   |

### Roles and interdependence

- **East Wing (left — Gather & Prep):** Pick up raw ingredients from the four crates (`Moonleaf`, `Emberroot`, `Crystal Dew`, `Star Dust`), process them at the **Mortar**, and place prepped items onto the three **Counter** slots in the center divider.
- **West Wing (right — Brew & Deliver):** Take prepped items from the **Counter**, drop them into the **Cauldron** (ingredient order does not matter, and a third matching ingredient can still be added while a shorter recipe is brewing), grab an empty flask from **Bottles**, scoop the potion when it shows `READY!`, and submit it at **Deliver**.
- **Trash:** Either wing can discard an unwanted held item at its **Trash** station.
- **Mana Surge (simultaneous 2-player task):** Brewing a **Phoenix Elixir** or completing every second order triggers a **Mana Surge** with a 12-second countdown. At least one player in the **East Wing** and one player in the **West Wing** must **hold** `Space` / `E` on their respective **Mana Valves** simultaneously for **2 seconds** to stabilize it for a bonus. Failing drains Stability, resets your streak, and clears the cauldron.

### Recipes

| Potion          | Prepped Ingredients              | Brew Time | Gold | Triggers Mana Surge |
| --------------- | -------------------------------- | --------- | ---- | ------------------- |
| Healing Draught | Moonleaf + Crystal Dew           | 3.5 s     | 100  | No                  |
| Flame Tonic     | Emberroot + Moonleaf             | 4.0 s     | 110  | No                  |
| Frost Elixir    | Crystal Dew + Star Dust          | 4.5 s     | 120  | No                  |
| Phoenix Elixir  | Moonleaf + Emberroot + Star Dust | 5.5 s     | 220  | Yes                 |

### Adding and removing bots

1. In the lobby, the host clicks **`+ Add Bot`** to fill an empty seat (up to 4 total seats). Each bot automatically joins whichever wing has fewer occupants.
2. Click **`- Remove Bot`** to dismiss the most recently added bot.
3. If a human joins a full 4-seat lobby that contains a bot, the server automatically frees a bot seat.
4. Bots run on the server and submit the exact same `{ moveX, moveY, interact }` input contract through the same room handler as human clients; they never mutate room state directly.

## Local development

Requires **Node.js >= 20** and **npm**.

```bash
npm install
npm run dev
```

This starts the Colyseus/Express server on port `2567` and the Vite frontend on port `5173`.

### Two-tab local verification

1. Open `http://localhost:5173` in Tab 1, click **Create Room**, and click **Copy Invite Link**.
2. Open the copied URL in Tab 2 (or paste the 6-character room code and click **Join Room**).
3. Ensure at least one seat is in each wing (or click **`+ Add Bot`** in Tab 1) and click **Start Round**.

### Common commands

| Command                            | Purpose                                                       |
| ---------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                      | Run server (`:2567`) and Vite client (`:5173`) concurrently   |
| `npm run check`                    | Run ESLint, Prettier check, TypeScript typecheck, and Vitest  |
| `npm run test`                     | Run all Vitest unit and integration tests once                |
| `npm run build`                    | Build `shared`, `client` (`client/dist`), and `server`        |
| `npm run test:hooks`               | Smoke-test local commit-message and safety-guardrail scripts  |
| `npm run evals`                    | Run automated agent evaluation checks under `evals/`          |
| `node scripts/check-doc-links.mjs` | Verify all relative links across top-level markdown documents |

## Deployment

The repository includes [`render.yaml`](./render.yaml) for single-service deployment on Render (free Node runtime):

- **Build command:** `npm ci --include=dev && npm run build`
- **Start command:** `npm start -w server` (serves `client/dist`, Colyseus WebSocket/matchmaking routes, and `/health` on `$PORT`)
- **Health check:** `GET /health` returns HTTP `200` with `{ "status": "ok", "service": "cauldron-crew", "uptimeSeconds": ..., "activeRooms": ... }`
