import { describe, expect, it } from "vitest";
import { parseRawInput, sanitizePlayerName } from "./inputGuard.js";

describe("server input and player name sanitization", () => {
  it("strips control characters, angle brackets, and caps name length at 16", () => {
    expect(sanitizePlayerName("  <script>AlchemistSuperLongName")).toBe("scriptAlchemistS");
    expect(sanitizePlayerName("\n\t   ")).toBe("Alchemist");
    expect(sanitizePlayerName(12345)).toBe("Alchemist");
  });

  it("bounds raw WebSocket input safely", () => {
    expect(parseRawInput(null)).toEqual({ moveX: 0, moveY: 0, interact: false });
    expect(parseRawInput({ moveX: 5, moveY: -3, interact: 1 })).toEqual({
      moveX: 1,
      moveY: -1,
      interact: true,
    });
  });
});
