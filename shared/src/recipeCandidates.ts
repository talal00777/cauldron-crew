import { RECIPES, type RecipeDef } from "./recipes.js";

export function getCandidateRecipes(current: readonly string[]): RecipeDef[] {
  if (current.length === 0) return [...RECIPES];
  return RECIPES.filter((recipe) => {
    const pool = [...recipe.ingredients];
    for (const item of current) {
      const idx = pool.indexOf(item);
      if (idx < 0) return false;
      pool.splice(idx, 1);
    }
    return true;
  });
}
