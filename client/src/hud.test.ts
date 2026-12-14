import { describe, expect, it } from "vitest";
import { formatItemLabel, formatStabilityHearts, formatTimer } from "./hud.js";

describe("HUD formatting helpers", () => {
  it("formats mm:ss timers cleanly and clamps negatives to 0:00", () => {
    expect(formatTimer(180)).toBe("3:00");
    expect(formatTimer(64.2)).toBe("1:05");
    expect(formatTimer(0)).toBe("0:00");
    expect(formatTimer(-5)).toBe("0:00");
  });

  it("renders clamped stability hearts", () => {
    expect(formatStabilityHearts(3, 5)).toBe("♥♥♥♡♡");
    expect(formatStabilityHearts(0, 5)).toBe("♡♡♡♡♡");
    expect(formatStabilityHearts(8, 5)).toBe("♥♥♥♥♥");
  });

  it("formats readable item labels", () => {
    expect(formatItemLabel("raw", "moonleaf")).toBe("Raw moonleaf");
    expect(formatItemLabel("prepped", "crystal_dew")).toBe("Prepped crystal dew");
    expect(formatItemLabel("flask", "empty_flask")).toBe("Empty Flask");
    expect(formatItemLabel("potion", "phoenix_elixir")).toBe("phoenix elixir");
  });
});
