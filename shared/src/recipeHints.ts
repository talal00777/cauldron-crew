import { INGREDIENT_META } from "./metadata.js";
import { getRecipeById } from "./recipes.js";
import type { IngredientId } from "./types.js";

export function formatRecipeHint(recipeId: string): string {
  const recipe = getRecipeById(recipeId);
  if (!recipe) return "";
  return recipe.ingredients
    .map((ing) => INGREDIENT_META[ing as IngredientId]?.short ?? ing)
    .join(" + ");
}
