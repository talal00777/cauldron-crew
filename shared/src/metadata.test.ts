import { describe, expect, it } from "vitest";
import { INGREDIENT_META } from "./metadata.js";

describe("ingredient metadata", () => {
  it("defines complete labels, short badges, and hex colors for all 4 ingredients", () => {
    const keys = Object.keys(INGREDIENT_META);
    expect(keys).toHaveLength(4);
    for (const meta of Object.values(INGREDIENT_META)) {
      expect(meta.label.length).toBeGreaterThan(2);
      expect(meta.short).toMatch(/^[A-Z]{2}$/);
      expect(meta.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
