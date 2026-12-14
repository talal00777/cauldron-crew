import { describe, expect, it } from "vitest";
import {
  GAME_NAME,
  INGREDIENT_META,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROUND_CONFIG,
  createHealthPayload,
  generateRoomCode,
  pickBalancedWing,
  pickNextOrderRecipe,
} from "./index.js";

describe("shared workspace barrel exports", () => {
  it("defines valid cooperative crew bounds and re-exports core helpers", () => {
    expect(GAME_NAME).toBe("Cauldron Crew");
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBeGreaterThanOrEqual(MIN_PLAYERS);
    expect(generateRoomCode()).toHaveLength(6);
    expect(pickBalancedWing(["east"])).toBe("west");
    expect(Object.keys(INGREDIENT_META)).toHaveLength(4);
    expect(ROUND_CONFIG.targetGold).toBe(500);
    expect(pickNextOrderRecipe(0).id).toBeTruthy();
  });

  it("formats non-negative health payloads with optional activeRooms", () => {
    expect(createHealthPayload(12.9)).toEqual({
      status: "ok",
      service: "cauldron-crew",
      uptimeSeconds: 12,
    });
    expect(createHealthPayload(-5, 3)).toEqual({
      status: "ok",
      service: "cauldron-crew",
      uptimeSeconds: 0,
      activeRooms: 3,
    });
  });
});
