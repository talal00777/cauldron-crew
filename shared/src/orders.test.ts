import { describe, expect, it } from "vitest";
import {
  createOrderTicket,
  evaluateRoundOutcome,
  fulfillMatchingOrder,
  tickOrders,
} from "./orders.js";

describe("order queue and win/lose rules", () => {
  it("decrements timers and counts expired orders", () => {
    const orders = [
      createOrderTicket("o1", "healing_draught", 100, 5),
      createOrderTicket("o2", "flame_tonic", 110, 20),
    ];
    const next = tickOrders(orders, 6);
    expect(next.expiredCount).toBe(1);
    expect(next.activeOrders).toHaveLength(1);
    expect(next.activeOrders[0]?.id).toBe("o2");
    expect(next.activeOrders[0]?.remainingSeconds).toBe(14);
  });

  it("fulfills the most urgent matching order", () => {
    const orders = [
      createOrderTicket("later", "healing_draught", 100, 30),
      createOrderTicket("urgent", "healing_draught", 100, 10),
      createOrderTicket("other", "flame_tonic", 110, 15),
    ];
    const result = fulfillMatchingOrder(orders, "healing_draught");
    expect(result.matched?.id).toBe("urgent");
    expect(result.remainingOrders.map((o) => o.id)).toEqual(["later", "other"]);

    const miss = fulfillMatchingOrder(orders, "frost_elixir");
    expect(miss.matched).toBeNull();
    expect(miss.remainingOrders).toHaveLength(3);
  });

  it("evaluates victory and defeat conditions deterministically", () => {
    expect(
      evaluateRoundOutcome({ gold: 500, targetGold: 500, stability: 3, remainingSeconds: 40 }),
    ).toBe("victory");
    expect(
      evaluateRoundOutcome({ gold: 600, targetGold: 500, stability: 0, remainingSeconds: 40 }),
    ).toBe("defeat");
    expect(
      evaluateRoundOutcome({ gold: 300, targetGold: 500, stability: 4, remainingSeconds: 0 }),
    ).toBe("defeat");
    expect(
      evaluateRoundOutcome({ gold: 300, targetGold: 500, stability: 4, remainingSeconds: 15 }),
    ).toBe("playing");
  });
});
