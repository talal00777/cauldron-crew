import { describe, expect, it } from "vitest";
import { COUNTER_X } from "./types.js";
import { getSpawnPosition } from "./spawns.js";

describe("wing spawn positions", () => {
  it("places all East slots left of the counter and all West slots right of the counter", () => {
    for (let i = 0; i < 4; i++) {
      expect(getSpawnPosition("east", i).x).toBeLessThan(COUNTER_X);
      expect(getSpawnPosition("west", i).x).toBeGreaterThan(COUNTER_X);
    }
  });
});
