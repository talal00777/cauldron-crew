import { describe, expect, it } from "vitest";
import {
  didStabilizeSurge,
  getIngredientVisual,
  getItemBadge,
  getOrderUrgency,
  getPotionVisual,
  getStationHighlight,
} from "./visuals.js";

describe("client UI visual helpers", () => {
  it("provides distinct colorblind-safe badges for all four core ingredients", () => {
    expect(getIngredientVisual("moonleaf").code).toBe("ML");
    expect(getIngredientVisual("emberroot").code).toBe("ER");
    expect(getIngredientVisual("crystal_dew").code).toBe("CD");
    expect(getIngredientVisual("star_dust").code).toBe("SD");

    const codes = ["moonleaf", "emberroot", "crystal_dew", "star_dust"].map(
      (id) => getIngredientVisual(id).code,
    );
    expect(new Set(codes).size).toBe(4);
  });

  it("formats flask, potion, ingredient, and unknown fallback badges cleanly", () => {
    expect(getItemBadge("", "")).toBeNull();
    expect(getItemBadge("flask", "empty_flask")?.code).toBe("FL");
    expect(getItemBadge("potion", "phoenix_elixir")?.code).toBe("PX");
    expect(getPotionVisual("aether_brew")).toMatchObject({ code: "AB", label: "Aether Brew" });
    expect(getIngredientVisual("sun_petal")).toMatchObject({ code: "SP", label: "Sun Petal" });
  });

  it("highlights empty counter slots only for East player holding a prepped ingredient", () => {
    const counters = [
      { stationId: "counter_0", itemKind: "", itemId: "" },
      { stationId: "counter_1", itemKind: "prepped", itemId: "moonleaf" },
    ];
    const cauldron = { status: "idle", ingredients: [] };

    expect(
      getStationHighlight({
        station: { id: "counter_0", kind: "counter", wing: "shared" },
        localPlayer: { wing: "east", heldKind: "prepped", heldId: "moonleaf" },
        counterSlots: counters,
        cauldron,
        surgeActive: false,
      }),
    ).toBe("action");

    // Occupied slot should not highlight for placement
    expect(
      getStationHighlight({
        station: { id: "counter_1", kind: "counter", wing: "shared" },
        localPlayer: { wing: "east", heldKind: "prepped", heldId: "moonleaf" },
        counterSlots: counters,
        cauldron,
        surgeActive: false,
      }),
    ).toBe("none");

    // Raw item highlights mortar, not counter
    expect(
      getStationHighlight({
        station: { id: "counter_0", kind: "counter", wing: "shared" },
        localPlayer: { wing: "east", heldKind: "raw", heldId: "moonleaf" },
        counterSlots: counters,
        cauldron,
        surgeActive: false,
      }),
    ).toBe("none");
    expect(
      getStationHighlight({
        station: { id: "mortar_1", kind: "mortar", wing: "east" },
        localPlayer: { wing: "east", heldKind: "raw", heldId: "moonleaf" },
        counterSlots: counters,
        cauldron,
        surgeActive: false,
      }),
    ).toBe("action");
  });

  it("highlights ready cauldron only when West player holds an empty flask", () => {
    const cauldronStation = { id: "cauldron_1", kind: "cauldron", wing: "west" as const };
    const readyCauldron = { status: "ready", ingredients: ["moonleaf", "crystal_dew"] };
    const brewingCauldron = { status: "brewing", ingredients: ["moonleaf", "crystal_dew"] };

    expect(
      getStationHighlight({
        station: cauldronStation,
        localPlayer: { wing: "west", heldKind: "flask", heldId: "empty_flask" },
        counterSlots: [],
        cauldron: readyCauldron,
        surgeActive: false,
      }),
    ).toBe("ready");

    expect(
      getStationHighlight({
        station: cauldronStation,
        localPlayer: { wing: "west", heldKind: "flask", heldId: "empty_flask" },
        counterSlots: [],
        cauldron: brewingCauldron,
        surgeActive: false,
      }),
    ).toBe("none");

    expect(
      getStationHighlight({
        station: cauldronStation,
        localPlayer: { wing: "west", heldKind: "", heldId: "" },
        counterSlots: [],
        cauldron: readyCauldron,
        surgeActive: false,
      }),
    ).toBe("none");
  });

  it("marks own wing Mana Valve urgent during an active surge and computes urgency thresholds", () => {
    expect(
      getStationHighlight({
        station: { id: "east_valve", kind: "mana_valve", wing: "east" },
        localPlayer: { wing: "east", heldKind: "", heldId: "" },
        counterSlots: [],
        cauldron: { status: "idle", ingredients: [] },
        surgeActive: true,
      }),
    ).toBe("urgent");
    expect(
      getStationHighlight({
        station: { id: "west_valve", kind: "mana_valve", wing: "west" },
        localPlayer: { wing: "east", heldKind: "", heldId: "" },
        counterSlots: [],
        cauldron: { status: "idle", ingredients: [] },
        surgeActive: true,
      }),
    ).toBe("none");

    expect(getOrderUrgency(50, 55).level).toBe("ok");
    expect(getOrderUrgency(20, 55).level).toBe("warn");
    expect(getOrderUrgency(10, 55).level).toBe("urgent");
    expect(getOrderUrgency(-5, 55)).toEqual({ ratio: 0, level: "urgent" });

    expect(didStabilizeSurge(null, 0)).toBe(false);
    expect(didStabilizeSurge(1, 1)).toBe(false);
    expect(didStabilizeSurge(1, 2)).toBe(true);
  });
});
