import { RECIPES, type RecipeDef } from "@cauldron-crew/shared";
import { describe, expect, it } from "vitest";
import { WorkshopSimulation } from "./WorkshopSimulation.js";

describe("WorkshopSimulation authoritative engine", () => {
  it("handles lobby setup, wing toggle, round start, movement clamping, and reset", () => {
    const sim = new WorkshopSimulation();
    const p1 = sim.addPlayer("p1", "Ada", "east", false);
    sim.addPlayer("p2", "Linus", "east", false);
    sim.toggleWing("p2");
    expect(sim.players.get("p2")?.wing).toBe("west");

    sim.startRound();
    expect(sim.phase).toBe("playing");
    expect(sim.orders).toHaveLength(2);

    sim.applyPlayerInput(p1.id, { moveX: 1, moveY: 0, interact: false });
    for (let i = 0; i < 40; i++) sim.step(0.05);
    expect(sim.players.get("p1")?.x).toBeLessThan(400);

    sim.resetToLobby();
    expect(sim.phase).toBe("lobby");
    expect(sim.orders).toHaveLength(0);
  });

  it("transitions to defeat when timer runs out below target gold", () => {
    const sim = new WorkshopSimulation();
    sim.addPlayer("p1", "Ada", "east", false);
    sim.addPlayer("p2", "Linus", "west", false);
    sim.startRound();
    sim.remainingSeconds = 0.05;
    sim.step(0.1);
    expect(sim.phase).toBe("defeat");
  });

  it("spawns orders dynamically from shared RECIPES via pickNextOrderRecipe", () => {
    const mutableRecipes = RECIPES as RecipeDef[];
    const customRecipe: RecipeDef = {
      id: "starlight_test_tonic",
      name: "Starlight Test Tonic",
      ingredients: ["moonleaf", "star_dust"],
      brewTimeSeconds: 4,
      gold: 175,
      triggersSurge: true,
    };
    mutableRecipes.push(customRecipe);
    try {
      const sim = new WorkshopSimulation();
      sim.addPlayer("p1", "Ada", "east", false);
      sim.addPlayer("p2", "Linus", "west", false);
      sim.startRound();

      const seen = new Set<string>(sim.orders.map((o) => o.recipeId));
      for (let i = 0; i < 12; i++) {
        sim.orders = [];
        sim.step(0.05);
        for (const order of sim.orders) seen.add(order.recipeId);
      }

      expect(seen.has(customRecipe.id)).toBe(true);
    } finally {
      const idx = mutableRecipes.findIndex((r) => r.id === customRecipe.id);
      if (idx >= 0) mutableRecipes.splice(idx, 1);
    }
  });
});
