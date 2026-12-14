import { describe, expect, it } from "vitest";
import { pickNextOrderRecipe } from "./orderSpawner.js";

describe("deterministic order recipe picker", () => {
  it("picks simple recipes for the first two orders and avoids immediate repeats", () => {
    const first = pickNextOrderRecipe(0);
    expect(first.triggersSurge).toBe(false);
    const second = pickNextOrderRecipe(1, first.id);
    expect(second.triggersSurge).toBe(false);
    expect(second.id).not.toBe(first.id);
  });

  it("can include Master Phoenix Elixir once order index reaches 2+", () => {
    const seen = new Set([2, 3, 4, 5, 6].map((i) => pickNextOrderRecipe(i).id));
    expect(seen.has("phoenix_elixir")).toBe(true);
  });
});
