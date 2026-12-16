import { describe, expect, it } from "vitest";
import { decideBotInput, type BotWorldSnapshot } from "./botPolicy.js";
import { RECIPES, type RecipeDef } from "./recipes.js";

const BASE_STATIONS = [
  {
    id: "crate_moonleaf",
    kind: "crate",
    wing: "east" as const,
    x: 90,
    y: 90,
    ingredient: "moonleaf",
  },
  { id: "mortar_1", kind: "mortar", wing: "east" as const, x: 235, y: 190 },
  { id: "east_valve", kind: "mana_valve", wing: "east" as const, x: 305, y: 410 },
  { id: "counter_0", kind: "counter", wing: "shared" as const, x: 400, y: 140 },
  { id: "cauldron_1", kind: "cauldron", wing: "west" as const, x: 565, y: 190 },
  { id: "bottle_rack", kind: "bottle_rack", wing: "west" as const, x: 705, y: 115 },
  { id: "delivery_window", kind: "delivery", wing: "west" as const, x: 705, y: 260 },
  { id: "west_valve", kind: "mana_valve", wing: "west" as const, x: 495, y: 410 },
];

describe("pure cooperative bot decision policy", () => {
  it("prioritizes holding Mana Valves for both East and West wings during an active surge", () => {
    const snapshot: BotWorldSnapshot = {
      activeSurge: { active: true, remainingSeconds: 9, progressSeconds: 0 },
      stations: BASE_STATIONS,
      players: [
        { id: "east-bot", wing: "east", x: 305, y: 410, heldItem: { kind: "raw", id: "moonleaf" } },
        {
          id: "west-bot",
          wing: "west",
          x: 615,
          y: 410,
          heldItem: { kind: "potion", id: "healing_draught" },
        },
      ],
      orders: [{ recipeId: "healing_draught" }],
      counterSlots: [{ stationId: "counter_0", item: null }],
      cauldrons: [{ stationId: "cauldron_1", ingredients: [], status: "idle" }],
    };

    expect(decideBotInput(snapshot, "east-bot")).toEqual({ moveX: 0, moveY: 0, interact: true });

    const west = decideBotInput(snapshot, "west-bot");
    expect(west.moveX).toBeLessThan(0);
    expect(west.interact).toBe(false);
  });

  it("drives East bot from crate -> mortar -> pass-through counter", () => {
    const base: BotWorldSnapshot = {
      activeSurge: { active: false, remainingSeconds: 0, progressSeconds: 0 },
      stations: BASE_STATIONS,
      players: [{ id: "east-bot", wing: "east", x: 90, y: 90, heldItem: null }],
      orders: [{ recipeId: "healing_draught" }],
      counterSlots: [{ stationId: "counter_0", item: null }],
      cauldrons: [{ stationId: "cauldron_1", ingredients: [], status: "idle" }],
    };

    // At crate_moonleaf -> pick up raw moonleaf
    expect(decideBotInput(base, "east-bot")).toEqual({ moveX: 0, moveY: 0, interact: true });

    // Holding raw -> move toward mortar
    const toMortar = decideBotInput(
      {
        ...base,
        players: [
          { id: "east-bot", wing: "east", x: 90, y: 90, heldItem: { kind: "raw", id: "moonleaf" } },
        ],
      },
      "east-bot",
    );
    expect(toMortar.moveX).toBeGreaterThan(0);

    // Holding prepped -> move toward counter
    const toCounter = decideBotInput(
      {
        ...base,
        players: [
          {
            id: "east-bot",
            wing: "east",
            x: 235,
            y: 190,
            heldItem: { kind: "prepped", id: "moonleaf" },
          },
        ],
      },
      "east-bot",
    );
    expect(toCounter.moveX).toBeGreaterThan(0);
  });

  it("drives West bot from counter -> cauldron -> bottle rack -> delivery window", () => {
    const snapshot: BotWorldSnapshot = {
      activeSurge: { active: false, remainingSeconds: 0, progressSeconds: 0 },
      stations: BASE_STATIONS,
      players: [{ id: "west-bot", wing: "west", x: 565, y: 190, heldItem: null }],
      orders: [{ recipeId: "healing_draught" }],
      counterSlots: [{ stationId: "counter_0", item: { kind: "prepped", id: "moonleaf" } }],
      cauldrons: [{ stationId: "cauldron_1", ingredients: [], status: "idle" }],
    };

    // Move left toward counter to grab prepped item
    expect(decideBotInput(snapshot, "west-bot").moveX).toBeLessThan(0);

    // When cauldron is ready, move right toward bottle rack
    const fetchBottle = decideBotInput(
      {
        ...snapshot,
        cauldrons: [
          { stationId: "cauldron_1", ingredients: ["moonleaf", "crystal_dew"], status: "ready" },
        ],
      },
      "west-bot",
    );
    expect(fetchBottle.moveX).toBeGreaterThan(0);

    // When holding potion at delivery window, interact
    const deliver = decideBotInput(
      {
        ...snapshot,
        players: [
          {
            id: "west-bot",
            wing: "west",
            x: 705,
            y: 260,
            heldItem: { kind: "potion", id: "healing_draught" },
          },
        ],
      },
      "west-bot",
    );
    expect(deliver).toEqual({ moveX: 0, moveY: 0, interact: true });
  });

  it("resolves required ingredients dynamically from RECIPES when requiredIngredients is omitted", () => {
    const mutableRecipes = RECIPES as RecipeDef[];
    const customRecipe: RecipeDef = {
      id: "starlight_test_tonic",
      name: "Starlight Test Tonic",
      ingredients: ["moonleaf"],
      brewTimeSeconds: 3,
      gold: 150,
      triggersSurge: true,
    };
    mutableRecipes.push(customRecipe);
    try {
      const snapshot: BotWorldSnapshot = {
        activeSurge: { active: false, remainingSeconds: 0, progressSeconds: 0 },
        stations: BASE_STATIONS,
        players: [{ id: "east-bot", wing: "east", x: 90, y: 90, heldItem: null }],
        orders: [{ recipeId: customRecipe.id }],
        counterSlots: [{ stationId: "counter_0", item: null }],
        cauldrons: [{ stationId: "cauldron_1", ingredients: [], status: "idle" }],
      };
      expect(decideBotInput(snapshot, "east-bot")).toEqual({ moveX: 0, moveY: 0, interact: true });
    } finally {
      const idx = mutableRecipes.findIndex((r) => r.id === customRecipe.id);
      if (idx >= 0) mutableRecipes.splice(idx, 1);
    }
  });
});
