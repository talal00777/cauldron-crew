import { describe, expect, it } from "vitest";
import { hasBalancedWings, pickBalancedWing } from "./lobby.js";

describe("lobby wing balancing", () => {
  it("alternates East and West assignments for 1 to 4 players", () => {
    expect(pickBalancedWing([])).toBe("east");
    expect(pickBalancedWing(["east"])).toBe("west");
    expect(pickBalancedWing(["east", "west"])).toBe("east");
    expect(pickBalancedWing(["east", "west", "east"])).toBe("west");
  });

  it("checks whether both wings are staffed", () => {
    expect(hasBalancedWings(["east", "west"])).toBe(true);
    expect(hasBalancedWings(["east", "east"])).toBe(false);
    expect(hasBalancedWings([])).toBe(false);
  });
});
