import { describe, expect, it } from "vitest";
import { getStreakMilestone } from "./milestones.js";

describe("streak milestone announcements", () => {
  it("returns labels only on 3x and 5x streaks", () => {
    expect(getStreakMilestone(2)).toBeNull();
    expect(getStreakMilestone(3)).toContain("3x");
    expect(getStreakMilestone(4)).toBeNull();
    expect(getStreakMilestone(5)).toContain("5x");
  });
});
