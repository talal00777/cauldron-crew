import { describe, expect, it } from "vitest";
import { formatJoinError } from "./network.js";

describe("formatJoinError", () => {
  it("maps Colyseus room errors to clear player-facing messages", () => {
    expect(formatJoinError(new Error("room ABC123 not found"))).toContain("Room code not found");
    expect(formatJoinError(new Error("room is locked"))).toContain("already full");
    expect(formatJoinError(new Error("timeout"))).toBe("timeout");
  });
});
