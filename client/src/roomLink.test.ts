import { describe, expect, it } from "vitest";
import {
  buildInviteUrl,
  buildWsEndpoint,
  extractRoomCodeFromSearch,
  isValidRoomCode,
  normalizeRoomCode,
} from "./roomLink.js";

describe("room code and invite link helpers", () => {
  it("normalizes and validates room codes", () => {
    expect(normalizeRoomCode("  ab-12cd ")).toBe("AB12CD");
    expect(isValidRoomCode("ab12cd")).toBe(true);
    expect(isValidRoomCode("12")).toBe(false);
    expect(isValidRoomCode("TOO-LONG-CODE")).toBe(false);
  });

  it("extracts valid room codes from query strings and builds invite URLs", () => {
    expect(extractRoomCodeFromSearch("?room=brew42")).toBe("BREW42");
    expect(extractRoomCodeFromSearch("?room=bad")).toBeNull();
    expect(extractRoomCodeFromSearch("")).toBeNull();
    expect(buildInviteUrl("https://game.example.com/", "/", "brew42")).toBe(
      "https://game.example.com/?room=BREW42",
    );
  });

  it("derives ws or wss endpoint from browser protocol", () => {
    expect(buildWsEndpoint({ protocol: "https:", host: "cauldron.onrender.com" })).toBe(
      "wss://cauldron.onrender.com",
    );
    expect(buildWsEndpoint({ protocol: "http:", host: "localhost:2567" })).toBe(
      "ws://localhost:2567",
    );
  });
});
