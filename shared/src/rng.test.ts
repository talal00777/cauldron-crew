import { describe, expect, it } from "vitest";
import { createSeededRng } from "./rng.js";

describe("seeded PRNG", () => {
  it("produces deterministic values in [0, 1) for matching seeds", () => {
    const r1 = createSeededRng(42);
    const r2 = createSeededRng(42);
    const seq1 = [r1(), r1(), r1(), r1()];
    const seq2 = [r2(), r2(), r2(), r2()];
    expect(seq1).toEqual(seq2);
    for (const v of seq1) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
