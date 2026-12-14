import { describe, expect, it } from "vitest";
import { formatEndSummary } from "./endScreen.js";

describe("end-of-round scorecard formatter", () => {
  it("formats victory and defeat summaries cleanly", () => {
    const win = formatEndSummary({
      phase: "victory",
      gold: 540,
      targetGold: 500,
      potionsDelivered: 4,
      surgesStabilized: 2,
    });
    expect(win.headline).toContain("Victory");
    expect(win.stats).toContain("Gold: 540 / 500");

    const loss = formatEndSummary({
      phase: "defeat",
      gold: 210,
      targetGold: 500,
      potionsDelivered: 2,
      surgesStabilized: 0,
    });
    expect(loss.headline).toContain("Overrun");
    expect(loss.stats).toContain("Mana Surges Stabilized: 0");
  });
});
