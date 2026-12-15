import { describe, expect, it } from "vitest";
import { WorkshopSimulation } from "../WorkshopSimulation.js";
import { AlchemistBotManager } from "./AlchemistBot.js";

describe("end-to-end bot-assisted cooperative round", () => {
  it("completes orders and stabilizes surges via standard applyPlayerInput", () => {
    const sim = new WorkshopSimulation();
    const bots = new AlchemistBotManager();

    const eastBot = bots.createBotSeat([]);
    sim.addPlayer(eastBot.id, eastBot.name, eastBot.wing, true);
    const westBot = bots.createBotSeat([eastBot.wing]);
    sim.addPlayer(westBot.id, westBot.name, westBot.wing, true);

    sim.startRound();
    for (let tick = 0; tick < 2000 && sim.phase === "playing"; tick++) {
      const snap = sim.toBotSnapshot();
      for (const p of sim.players.values()) {
        if (p.isBot) {
          sim.applyPlayerInput(p.id, bots.computeInput(snap, p.id));
        }
      }
      sim.step(0.05);
    }

    expect(sim.potionsDelivered).toBeGreaterThanOrEqual(2);
    expect(sim.surgesStabilized).toBeGreaterThanOrEqual(1);
    expect(sim.gold).toBeGreaterThanOrEqual(250);
  });
});
