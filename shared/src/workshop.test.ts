import { describe, expect, it } from "vitest";
import { WORKSHOP_STATIONS } from "./types.js";
import {
  applyStationInteraction,
  createInitialCauldron,
  createInitialCounters,
  tickCauldron,
} from "./workshop.js";

function station(id: string) {
  const found = WORKSHOP_STATIONS.find((s) => s.id === id);
  if (!found) throw new Error(`Missing station ${id}`);
  return found;
}

describe("cooperative workshop station and counter interactions", () => {
  it("completes the full East -> Counter -> West -> Delivery potion loop", () => {
    let counters = createInitialCounters();
    let cauldron = createInitialCauldron();

    // East picks up raw moonleaf, grinds at mortar, places on counter_0
    let east = applyStationInteraction({
      station: station("crate_moonleaf"),
      heldItem: null,
      counterSlots: counters,
      cauldron,
    });
    expect(east.heldItem).toEqual({ kind: "raw", id: "moonleaf" });

    east = applyStationInteraction({
      station: station("mortar_1"),
      heldItem: east.heldItem,
      counterSlots: east.counterSlots,
      cauldron: east.cauldron,
    });
    expect(east.heldItem).toEqual({ kind: "prepped", id: "moonleaf" });

    east = applyStationInteraction({
      station: station("counter_0"),
      heldItem: east.heldItem,
      counterSlots: east.counterSlots,
      cauldron: east.cauldron,
    });
    expect(east.heldItem).toBeNull();
    counters = east.counterSlots;
    expect(counters[0]?.item).toEqual({ kind: "prepped", id: "moonleaf" });

    // West picks up moonleaf from counter_0 and drops it in the cauldron
    let west = applyStationInteraction({
      station: station("counter_0"),
      heldItem: null,
      counterSlots: counters,
      cauldron,
    });
    expect(west.heldItem).toEqual({ kind: "prepped", id: "moonleaf" });
    counters = west.counterSlots;

    west = applyStationInteraction({
      station: station("cauldron_1"),
      heldItem: west.heldItem,
      counterSlots: counters,
      cauldron,
    });
    cauldron = west.cauldron;
    expect(cauldron.ingredients).toEqual(["moonleaf"]);
    expect(cauldron.status).toBe("idle");

    // West adds prepped crystal_dew -> starts brewing healing_draught
    west = applyStationInteraction({
      station: station("cauldron_1"),
      heldItem: { kind: "prepped", id: "crystal_dew" },
      counterSlots: counters,
      cauldron,
    });
    cauldron = west.cauldron;
    expect(cauldron.status).toBe("brewing");
    expect(cauldron.recipeId).toBe("healing_draught");
    expect(west.triggerSurge).toBe(false);

    // Tick cauldron to ready
    cauldron = tickCauldron(cauldron, 4);
    expect(cauldron.status).toBe("ready");

    // West grabs flask, bottles potion, and delivers
    west = applyStationInteraction({
      station: station("bottle_rack"),
      heldItem: null,
      counterSlots: counters,
      cauldron,
    });
    expect(west.heldItem).toEqual({ kind: "flask", id: "empty_flask" });

    west = applyStationInteraction({
      station: station("cauldron_1"),
      heldItem: west.heldItem,
      counterSlots: counters,
      cauldron,
    });
    expect(west.heldItem).toEqual({ kind: "potion", id: "healing_draught" });
    expect(west.cauldron.status).toBe("idle");

    west = applyStationInteraction({
      station: station("delivery_window"),
      heldItem: west.heldItem,
      counterSlots: counters,
      cauldron: west.cauldron,
    });
    expect(west.heldItem).toBeNull();
    expect(west.deliveredRecipeId).toBe("healing_draught");
  });

  it("triggers Mana Surge on Phoenix Elixir and rejects raw items on the pass-through counter", () => {
    const counters = createInitialCounters();
    let cauldron = createInitialCauldron();

    // Reject placing raw item on pass-through counter (must grind first)
    const badPlace = applyStationInteraction({
      station: station("counter_0"),
      heldItem: { kind: "raw", id: "moonleaf" },
      counterSlots: counters,
      cauldron,
    });
    expect(badPlace.changed).toBe(false);

    // Phoenix Elixir (3 ingredients) triggers surge
    for (const id of ["moonleaf", "emberroot"]) {
      const step = applyStationInteraction({
        station: station("cauldron_1"),
        heldItem: { kind: "prepped", id },
        counterSlots: counters,
        cauldron,
      });
      cauldron = step.cauldron;
    }
    const finalStep = applyStationInteraction({
      station: station("cauldron_1"),
      heldItem: { kind: "prepped", id: "star_dust" },
      counterSlots: counters,
      cauldron,
    });
    expect(finalStep.cauldron.recipeId).toBe("phoenix_elixir");
    expect(finalStep.triggerSurge).toBe(true);

    // Trash discards held item
    const trashed = applyStationInteraction({
      station: station("trash_east"),
      heldItem: { kind: "raw", id: "emberroot" },
      counterSlots: counters,
      cauldron,
    });
    expect(trashed.heldItem).toBeNull();
    expect(trashed.changed).toBe(true);
  });
});
