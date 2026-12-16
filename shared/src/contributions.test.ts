import { describe, expect, it } from "vitest";
import { createContribution, recordContribution } from "./contributions.js";

describe("per-player contribution tracker", () => {
  it("increments contribution counters immutably", () => {
    const initial = Object.freeze(createContribution());
    const afterPrep = recordContribution(initial, "prepped");
    const afterSurge = recordContribution(afterPrep, "surgesHelped");
    expect(afterSurge).toEqual({ prepped: 1, delivered: 0, surgesHelped: 1 });
    expect(initial.prepped).toBe(0);
  });
});
