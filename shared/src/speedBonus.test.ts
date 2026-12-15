import { describe, expect, it } from "vitest";
import { FAST_DELIVERY_BONUS, computeSpeedBonus } from "./speedBonus.js";

describe("fast-delivery speed bonus", () => {
  it("awards bonus only when more than half the order timer remains", () => {
    expect(computeSpeedBonus(35, 55)).toBe(FAST_DELIVERY_BONUS);
    expect(computeSpeedBonus(27.5, 55)).toBe(0);
    expect(computeSpeedBonus(10, 55)).toBe(0);
    expect(computeSpeedBonus(10, 0)).toBe(0);
  });
});
