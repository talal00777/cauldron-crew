import { describe, expect, it } from "vitest";
import { CAULDRON_IDLE_WARN_SECONDS, isCauldronIdleUrgent } from "./cauldronWarning.js";

describe("cauldron ready-idle warning", () => {
  it("flags urgency only when ready beyond threshold", () => {
    expect(isCauldronIdleUrgent("ready", CAULDRON_IDLE_WARN_SECONDS)).toBe(true);
    expect(isCauldronIdleUrgent("ready", CAULDRON_IDLE_WARN_SECONDS - 0.1)).toBe(false);
    expect(isCauldronIdleUrgent("brewing", 20)).toBe(false);
    expect(isCauldronIdleUrgent("idle", 20)).toBe(false);
  });
});
