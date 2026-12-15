import { describe, expect, it } from "vitest";
import { WING_ROLES } from "./roles.js";

describe("wing role labels", () => {
  it("provides clear titles and hints for both East and West wings", () => {
    expect(WING_ROLES.east.title).toContain("East");
    expect(WING_ROLES.west.title).toContain("West");
    expect(WING_ROLES.east.hint).toContain("Counter");
    expect(WING_ROLES.west.hint).toContain("Cauldron");
  });
});
