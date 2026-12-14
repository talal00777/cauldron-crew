import { describe, expect, it } from "vitest";
import { canStartRound } from "./lobbyRules.js";

describe("server lobby start validation", () => {
  it("rejects solo or single-wing lobbies", () => {
    expect(canStartRound([{ id: "p1", wing: "east", isBot: false }]).ok).toBe(false);
    expect(
      canStartRound([
        { id: "p1", wing: "east", isBot: false },
        { id: "b1", wing: "east", isBot: true },
      ]).ok,
    ).toBe(false);
  });

  it("accepts balanced human+bot crews of 2 to 4 players", () => {
    expect(
      canStartRound([
        { id: "p1", wing: "east", isBot: false },
        { id: "b1", wing: "west", isBot: true },
      ]),
    ).toEqual({ ok: true });
  });
});
