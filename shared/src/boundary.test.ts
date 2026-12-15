import { describe, expect, it } from "vitest";
import { detectInteractEdge } from "./interactEdge.js";
import { formatRecipeHint } from "./recipeHints.js";
import { createSeededRng } from "./rng.js";
import { getSpawnPosition } from "./spawns.js";
import { ARENA_HEIGHT, ARENA_WIDTH, COUNTER_X } from "./types.js";

describe("shared boundary regressions", () => {
  it("keeps negative and large spawn indices strictly within bounds", () => {
    for (const idx of [-3, -1, 0, 5, 99]) {
      const e = getSpawnPosition("east", idx);
      const w = getSpawnPosition("west", idx);
      expect(e.x).toBeGreaterThan(0);
      expect(e.x).toBeLessThan(COUNTER_X);
      expect(w.x).toBeGreaterThan(COUNTER_X);
      expect(w.x).toBeLessThan(ARENA_WIDTH);
      expect(e.y).toBeLessThan(ARENA_HEIGHT);
      expect(w.y).toBeLessThan(ARENA_HEIGHT);
    }
  });

  it("handles empty recipe ids, edge-trigger resets, and distinct RNG seeds", () => {
    expect(formatRecipeHint("")).toBe("");
    expect(detectInteractEdge(true, false).justPressed).toBe(false);
    const a = createSeededRng(1)();
    const b = createSeededRng(2)();
    expect(a).not.toBe(b);
  });
});
