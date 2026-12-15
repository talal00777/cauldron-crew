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
});
