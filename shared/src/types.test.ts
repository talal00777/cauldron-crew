import { describe, expect, it } from "vitest";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  COUNTER_HALF_WIDTH,
  COUNTER_X,
  PLAYER_RADIUS,
  WORKSHOP_STATIONS,
  clampPlayerPosition,
  findNearestStation,
  sanitizePlayerInput,
} from "./types.js";

describe("workshop arena layout and input sanitization", () => {
  it("prevents east and west players from crossing the pass-through counter", () => {
    const eastAtDivider = clampPlayerPosition(700, 250, "east");
    expect(eastAtDivider.x).toBe(COUNTER_X - COUNTER_HALF_WIDTH - PLAYER_RADIUS);

    const westAtDivider = clampPlayerPosition(100, 250, "west");
    expect(westAtDivider.x).toBe(COUNTER_X + COUNTER_HALF_WIDTH + PLAYER_RADIUS);

    const outOfBounds = clampPlayerPosition(-50, ARENA_HEIGHT + 99, "east");
    expect(outOfBounds).toEqual({ x: PLAYER_RADIUS, y: ARENA_HEIGHT - PLAYER_RADIUS });
    expect(clampPlayerPosition(ARENA_WIDTH + 99, -10, "west")).toEqual({
      x: ARENA_WIDTH - PLAYER_RADIUS,
      y: PLAYER_RADIUS,
    });
  });

  it("sanitizes diagonal movement and invalid numbers", () => {
    const diag = sanitizePlayerInput({ moveX: 1, moveY: 1, interact: true });
    expect(Math.hypot(diag.moveX, diag.moveY)).toBeCloseTo(1, 5);
    expect(diag.interact).toBe(true);

    expect(sanitizePlayerInput({ moveX: Number.NaN, moveY: Infinity })).toEqual({
      moveX: 0,
      moveY: 0,
      interact: false,
    });
  });

  it("allows both wings to reach shared pass-through counters but not opposite wing stations", () => {
    expect(WORKSHOP_STATIONS.filter((s) => s.kind === "counter")).toHaveLength(3);
    expect(findNearestStation(350, 140, "east")?.id).toBe("counter_0");
    expect(findNearestStation(450, 140, "west")?.id).toBe("counter_0");
    expect(findNearestStation(565, 190, "east")).toBeNull();
    expect(findNearestStation(235, 190, "west")).toBeNull();
  });
});
