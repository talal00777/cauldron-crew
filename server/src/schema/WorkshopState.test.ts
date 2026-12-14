import { describe, expect, it } from "vitest";
import { PlayerSchema, WorkshopState } from "./WorkshopState.js";

describe("Colyseus WorkshopState schema", () => {
  it("initializes synchronized lobby defaults cleanly", () => {
    const state = new WorkshopState();
    expect(state.phase).toBe("lobby");
    expect(state.targetGold).toBe(500);
    expect(state.stability).toBe(5);
    expect(state.cauldron.status).toBe("idle");
    expect(state.surge.active).toBe(false);

    const player = new PlayerSchema({ id: "p1", name: "Ada", wing: "east" });
    state.players.set("p1", player);
    expect(state.players.get("p1")?.name).toBe("Ada");
  });
});
