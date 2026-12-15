import { describe, expect, it } from "vitest";
import { presentHud } from "./gameView.js";

describe("game HUD presenter", () => {
  it("formats HUD counters and readable recipe ingredients per active order", () => {
    const hud = presentHud({
      gold: 215,
      targetGold: 500,
      stability: 4,
      maxStability: 5,
      streak: 2,
      remainingSeconds: 125,
      orders: [{ id: "o1", recipeId: "healing_draught", remainingSeconds: 32.1, gold: 100 }],
    });
    expect(hud.goldText).toBe("Gold: 215 / 500");
    expect(hud.timerText).toBe("Time: 2:05");
    expect(hud.stabilityText).toBe("Stability: ♥♥♥♥♡");
    expect(hud.orderLines[0]).toContain("Healing Draught");
    expect(hud.orderLines[0]).toContain("moonleaf + crystal dew");
  });
});
