import { describe, expect, it } from "vitest";
import { ROUND_CONFIG } from "./config.js";

describe("round preset configuration", () => {
  it("defines sane positive bounds for short 2-4 minute rounds", () => {
    expect(ROUND_CONFIG.roundSeconds).toBeGreaterThanOrEqual(120);
    expect(ROUND_CONFIG.roundSeconds).toBeLessThanOrEqual(240);
    expect(ROUND_CONFIG.targetGold).toBeGreaterThan(0);
    expect(ROUND_CONFIG.maxStability).toBeGreaterThanOrEqual(3);
    expect(ROUND_CONFIG.surgeRequiredHoldSeconds).toBeLessThan(ROUND_CONFIG.surgeDurationSeconds);
  });
});
