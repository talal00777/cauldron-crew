import { describe, expect, it } from "vitest";
import { WORKSHOP_STATIONS } from "@cauldron-crew/shared";
import { AlchemistBotManager } from "./AlchemistBot.js";

describe("AlchemistBotManager (input-only invariant)", () => {
  it("balances bot wings and computes pure PlayerInput without mutating state", () => {
    const mgr = new AlchemistBotManager();
    const b1 = mgr.createBotSeat(["east"]);
    expect(b1.wing).toBe("west");
    expect(b1.id).toMatch(/^bot_/);

    const b2 = mgr.createBotSeat(["east", "west"]);
    expect(b2.wing).toBe("east");

    const input = mgr.computeInput(
      {
        activeSurge: { active: true, remainingSeconds: 10, progressSeconds: 0 },
        stations: WORKSHOP_STATIONS,
        players: [{ id: b1.id, wing: "west", x: 495, y: 410, heldItem: null }],
        orders: [],
        counterSlots: [],
        cauldrons: [],
      },
      b1.id,
    );
    expect(input).toEqual({ moveX: 0, moveY: 0, interact: true });
  });
});
