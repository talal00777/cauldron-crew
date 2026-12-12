import { describe, expect, it } from "vitest";
import { createIdleSurge, tickManaSurge, triggerManaSurge } from "./surge.js";

describe("dual-valve Mana Surge state machine", () => {
  it("does nothing while idle", () => {
    const idle = createIdleSurge();
    const next = tickManaSurge(idle, 1, true, true);
    expect(next.outcome).toBe("none");
    expect(next.state.active).toBe(false);
  });

  it("only progresses when BOTH East and West players hold their valves", () => {
    const surge = triggerManaSurge(12, 2);
    const eastOnly = tickManaSurge(surge, 1.5, true, false);
    expect(eastOnly.outcome).toBe("none");
    expect(eastOnly.state.progressSeconds).toBe(0);
    expect(eastOnly.state.remainingSeconds).toBe(10.5);

    const westOnly = tickManaSurge(eastOnly.state, 1.5, false, true);
    expect(westOnly.state.progressSeconds).toBe(0);

    const both = tickManaSurge(westOnly.state, 2.0, true, true);
    expect(both.outcome).toBe("stabilized");
    expect(both.state.active).toBe(false);
  });

  it("explodes when countdown expires without simultaneous stabilization", () => {
    const surge = triggerManaSurge(5, 2);
    const expired = tickManaSurge(surge, 5, true, false);
    expect(expired.outcome).toBe("exploded");
    expect(expired.state.active).toBe(false);
  });
});
