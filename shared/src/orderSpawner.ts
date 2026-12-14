import { RECIPES, type RecipeDef } from "./recipes.js";

export function pickNextOrderRecipe(orderIndex: number, lastRecipeId?: string): RecipeDef {
  const simple = RECIPES.filter((r) => !r.triggersSurge);
  const pool = orderIndex >= 2 ? RECIPES : simple.length > 0 ? simple : RECIPES;
  const filtered =
    pool.length > 1 && lastRecipeId ? pool.filter((r) => r.id !== lastRecipeId) : pool;
  const chosen = filtered[Math.abs(orderIndex) % filtered.length] ?? RECIPES[0];
  if (!chosen) {
    throw new Error("RECIPES cannot be empty");
  }
  return chosen;
}
