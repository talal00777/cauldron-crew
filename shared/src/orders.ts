export interface OrderTicket {
  id: string;
  recipeId: string;
  remainingSeconds: number;
  maxSeconds: number;
  gold: number;
}

export type RoundOutcome = "playing" | "victory" | "defeat";

export function createOrderTicket(
  id: string,
  recipeId: string,
  gold: number,
  durationSeconds = 45,
): OrderTicket {
  return {
    id,
    recipeId,
    remainingSeconds: durationSeconds,
    maxSeconds: durationSeconds,
    gold,
  };
}

export function tickOrders(
  orders: readonly OrderTicket[],
  dtSeconds: number,
): { activeOrders: OrderTicket[]; expiredCount: number } {
  const activeOrders: OrderTicket[] = [];
  let expiredCount = 0;
  for (const order of orders) {
    const remainingSeconds = order.remainingSeconds - dtSeconds;
    if (remainingSeconds <= 0) {
      expiredCount += 1;
    } else {
      activeOrders.push({ ...order, remainingSeconds });
    }
  }
  return { activeOrders, expiredCount };
}

export function fulfillMatchingOrder(
  orders: readonly OrderTicket[],
  recipeId: string,
): { matched: OrderTicket | null; remainingOrders: OrderTicket[] } {
  let bestIdx = -1;
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (!order || order.recipeId !== recipeId) continue;
    const currentBest = bestIdx >= 0 ? orders[bestIdx] : undefined;
    if (!currentBest || order.remainingSeconds < currentBest.remainingSeconds) {
      bestIdx = i;
    }
  }
  if (bestIdx < 0) {
    return { matched: null, remainingOrders: [...orders] };
  }
  const matched = orders[bestIdx] ?? null;
  const remainingOrders = orders.filter((_, i) => i !== bestIdx);
  return { matched, remainingOrders };
}

export function evaluateRoundOutcome(params: {
  gold: number;
  targetGold: number;
  stability: number;
  remainingSeconds: number;
}): RoundOutcome {
  if (params.stability <= 0) return "defeat";
  if (params.gold >= params.targetGold) return "victory";
  if (params.remainingSeconds <= 0) return "defeat";
  return "playing";
}
