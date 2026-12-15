import { describe, expect, it } from "vitest";
import { computeLobbyControls } from "./lobbyView.js";

describe("lobby view controls state", () => {
  it("disables start when solo or unbalanced, enables when balanced 2+ crew", () => {
    const solo = computeLobbyControls(
      [{ id: "p1", name: "Ada", wing: "east", isBot: false }],
      true,
    );
    expect(solo.canAddBot).toBe(true);
    expect(solo.canRemoveBot).toBe(false);
    expect(solo.canStart).toBe(false);

    const balanced = computeLobbyControls(
      [
        { id: "p1", name: "Ada", wing: "east", isBot: false },
        { id: "b1", name: "Merlin-Bot", wing: "west", isBot: true },
      ],
      true,
    );
    expect(balanced.canAddBot).toBe(true);
    expect(balanced.canRemoveBot).toBe(true);
    expect(balanced.canStart).toBe(true);
  });

  it("disables Add Bot at 4 players and hides host actions for guests", () => {
    const full = [
      { id: "1", name: "A", wing: "east" as const, isBot: false },
      { id: "2", name: "B", wing: "west" as const, isBot: false },
      { id: "3", name: "C", wing: "east" as const, isBot: true },
      { id: "4", name: "D", wing: "west" as const, isBot: true },
    ];
    expect(computeLobbyControls(full, true).canAddBot).toBe(false);
    expect(computeLobbyControls(full, false).canStart).toBe(false);
  });
});
