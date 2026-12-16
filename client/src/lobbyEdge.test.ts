import { describe, expect, it } from "vitest";
import { computeLobbyControls } from "./lobbyView.js";

describe("lobby edge-case seat calculations", () => {
  it("handles empty lobby and unbalanced 3-player crews safely", () => {
    const empty = computeLobbyControls([], true);
    expect(empty.canStart).toBe(false);
    expect(empty.canAddBot).toBe(true);
    expect(empty.canRemoveBot).toBe(false);

    const allEast = computeLobbyControls(
      [
        { id: "1", name: "A", wing: "east", isBot: false },
        { id: "2", name: "B", wing: "east", isBot: false },
        { id: "3", name: "C", wing: "east", isBot: true },
      ],
      true,
    );
    expect(allEast.canStart).toBe(false);
    expect(allEast.startHint).toContain("East and one to West");
  });
});
