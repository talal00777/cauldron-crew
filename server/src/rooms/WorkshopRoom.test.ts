import { describe, expect, it } from "vitest";
import { WorkshopRoom } from "./WorkshopRoom.js";

describe("WorkshopRoom class", () => {
  it("exports WorkshopRoom extending Colyseus Room cleanly", () => {
    expect(typeof WorkshopRoom).toBe("function");
    expect(typeof WorkshopRoom.prototype.onCreate).toBe("function");
    expect(typeof WorkshopRoom.prototype.onJoin).toBe("function");
    expect(typeof WorkshopRoom.prototype.onDrop).toBe("function");
    expect(typeof WorkshopRoom.prototype.onLeave).toBe("function");
  });
});
