import { describe, expect, it } from "vitest";
import { GAME_NAME, MAX_PLAYERS, MIN_PLAYERS, createHealthPayload } from "./index.js";

describe("shared workspace baseline", () => {
  it("defines valid cooperative crew bounds", () => {
    expect(GAME_NAME).toBe("Cauldron Crew");
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBeGreaterThanOrEqual(MIN_PLAYERS);
  });

  it("formats non-negative health payloads", () => {
    expect(createHealthPayload(12.9)).toEqual({
      status: "ok",
      service: "cauldron-crew",
      uptimeSeconds: 12,
    });
    expect(createHealthPayload(-5).uptimeSeconds).toBe(0);
  });
});
