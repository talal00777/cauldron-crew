import { describe, expect, it } from "vitest";
import { RoomCodeRegistry } from "./roomRegistry.js";

describe("RoomCodeRegistry", () => {
  it("registers, resolves case-insensitively, prevents duplicates, and releases cleanly", () => {
    const reg = new RoomCodeRegistry();
    expect(reg.register("brew42", "room_1")).toBe(true);
    expect(reg.register("BREW42", "room_2")).toBe(false);
    expect(reg.resolve(" brew42 ")).toBe("room_1");
    expect(reg.size()).toBe(1);

    reg.releaseByRoomId("room_1");
    expect(reg.resolve("BREW42")).toBeNull();
    expect(reg.size()).toBe(0);
  });
});
