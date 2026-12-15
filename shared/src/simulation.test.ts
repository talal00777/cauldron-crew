import { describe, expect, it } from "vitest";
import { decideBotInput, type BotWorldSnapshot } from "./botPolicy.js";
import { createOrderTicket, fulfillMatchingOrder } from "./orders.js";
import { applyOrderSuccess, applySurgeBonus } from "./scoring.js";
import { tickManaSurge, triggerManaSurge } from "./surge.js";
import {
  PLAYER_SPEED,
  WORKSHOP_STATIONS,
  clampPlayerPosition,
  findNearestStation,
  type HeldItem,
  type Wing,
} from "./types.js";
import {
  applyStationInteraction,
  createInitialCauldron,
  createInitialCounters,
  tickCauldron,
} from "./workshop.js";

describe("multi-tick cooperative bot simulation", () => {
  it("completes a potion order and stabilizes a Mana Surge using only standard PlayerInput", () => {
    const dt = 0.05;
    const players: {
      id: string;
      wing: Wing;
      x: number;
      y: number;
      heldItem: HeldItem | null;
      prevInteract: boolean;
    }[] = [
      { id: "bot-e", wing: "east", x: 180, y: 200, heldItem: null, prevInteract: false },
      { id: "bot-w", wing: "west", x: 560, y: 200, heldItem: null, prevInteract: false },
    ];
    let counters = createInitialCounters();
    let cauldron = createInitialCauldron();
    let orders = [createOrderTicket("o1", "healing_draught", 100, 60)];
    let score = { gold: 0, stability: 4, maxStability: 5, streak: 0 };
    let surge = triggerManaSurge(12, 2);
    let surgesStabilized = 0;

    for (let tick = 0; tick < 600; tick++) {
      const snapshot: BotWorldSnapshot = {
        activeSurge: surge,
        stations: WORKSHOP_STATIONS,
        players: players.map((p) => ({
          id: p.id,
          wing: p.wing,
          x: p.x,
          y: p.y,
          heldItem: p.heldItem,
        })),
        orders: orders.map((o) => ({ recipeId: o.recipeId })),
        counterSlots: counters,
        cauldrons: [
          {
            stationId: cauldron.stationId,
            ingredients: cauldron.ingredients,
            status: cauldron.status,
          },
        ],
      };

      let eastHolding = false;
      let westHolding = false;

      for (const p of players) {
        const input = decideBotInput(snapshot, p.id);
        const pos = clampPlayerPosition(
          p.x + input.moveX * PLAYER_SPEED * dt,
          p.y + input.moveY * PLAYER_SPEED * dt,
          p.wing,
        );
        p.x = pos.x;
        p.y = pos.y;

        const near = findNearestStation(p.x, p.y, p.wing);
        if (input.interact && near?.kind === "mana_valve") {
          if (p.wing === "east") eastHolding = true;
          else westHolding = true;
        } else if (input.interact && !p.prevInteract && near) {
          const res = applyStationInteraction({
            station: near,
            heldItem: p.heldItem,
            counterSlots: counters,
            cauldron,
          });
          p.heldItem = res.heldItem;
          counters = res.counterSlots;
          cauldron = res.cauldron;
          if (res.deliveredRecipeId) {
            const fulfilled = fulfillMatchingOrder(orders, res.deliveredRecipeId);
            orders = fulfilled.remainingOrders;
            if (fulfilled.matched) {
              score = applyOrderSuccess(score, fulfilled.matched.gold);
            }
          }
        }
        p.prevInteract = input.interact;
      }

      cauldron = tickCauldron(cauldron, dt);
      const surgeTick = tickManaSurge(surge, dt, eastHolding, westHolding);
      surge = surgeTick.state;
      if (surgeTick.outcome === "stabilized") {
        surgesStabilized += 1;
        score = applySurgeBonus(score);
      }

      if (orders.length === 0 && surgesStabilized >= 1) break;
    }

    expect(surgesStabilized).toBe(1);
    expect(orders).toHaveLength(0);
    expect(score.gold).toBeGreaterThanOrEqual(150);
    expect(score.stability).toBe(5);
  });
});
