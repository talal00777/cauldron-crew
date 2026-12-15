import { getRecipeById } from "@cauldron-crew/shared";
import { formatStabilityHearts, formatTimer } from "./hud.js";

export interface HudSnapshot {
  gold: number;
  targetGold: number;
  stability: number;
  maxStability: number;
  streak: number;
  remainingSeconds: number;
  orders: readonly { id: string; recipeId: string; remainingSeconds: number; gold: number }[];
}

export interface PresentedHud {
  goldText: string;
  timerText: string;
  stabilityText: string;
  streakText: string;
  orderLines: string[];
}

export function presentHud(snap: HudSnapshot): PresentedHud {
  return {
    goldText: `Gold: ${snap.gold} / ${snap.targetGold}`,
    timerText: `Time: ${formatTimer(snap.remainingSeconds)}`,
    stabilityText: `Stability: ${formatStabilityHearts(snap.stability, snap.maxStability)}`,
    streakText: `Streak: x${snap.streak}`,
    orderLines: snap.orders.map((o) => {
      const recipe = getRecipeById(o.recipeId);
      const name = recipe?.name ?? o.recipeId;
      const reqs = recipe ? recipe.ingredients.map((i) => i.replace(/_/g, " ")).join(" + ") : "";
      return `${name} (${reqs}) — ${Math.ceil(o.remainingSeconds)}s (${o.gold}g)`;
    }),
  };
}
