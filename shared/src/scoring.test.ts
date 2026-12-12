import { describe, expect, it } from "vitest";
import { applyOrderSuccess, applyOverboilPenalty, applySurgeBonus } from "./scoring.js";

describe("workshop scoring and overboil penalties", () => {
  it("clamps stability at zero and resets streak without mutating input", () => {
    const atZero = Object.freeze({ gold: 200, stability: 0, maxStability: 5, streak: 4 });
    expect(applyOverboilPenalty(atZero)).toEqual({
      gold: 200,
      stability: 0,
      maxStability: 5,
      streak: 0,
    });

    const healthy = Object.freeze({ gold: 150, stability: 3, maxStability: 5, streak: 2 });
    expect(applyOverboilPenalty(healthy)).toEqual({
      gold: 150,
      stability: 2,
      maxStability: 5,
      streak: 0,
    });
  });

  it("adds bounded streak bonus on consecutive successful orders", () => {
    let state = { gold: 0, stability: 5, maxStability: 5, streak: 0 };
    state = applyOrderSuccess(state, 100);
    expect(state).toEqual({ gold: 100, stability: 5, maxStability: 5, streak: 1 });

    state = applyOrderSuccess(state, 100);
    expect(state).toEqual({ gold: 215, stability: 5, maxStability: 5, streak: 2 });

    const capped = applyOrderSuccess(
      Object.freeze({ gold: 500, stability: 5, maxStability: 5, streak: 10 }),
      100,
    );
    expect(capped).toEqual({ gold: 675, stability: 5, maxStability: 5, streak: 11 });
  });

  it("caps stability restoration on surge stabilization bonus", () => {
    expect(applySurgeBonus({ gold: 100, stability: 4, maxStability: 5, streak: 1 })).toEqual({
      gold: 150,
      stability: 5,
      maxStability: 5,
      streak: 1,
    });
    expect(applySurgeBonus({ gold: 100, stability: 5, maxStability: 5, streak: 1 }).stability).toBe(
      5,
    );
  });
});
