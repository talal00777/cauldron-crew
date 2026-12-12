import { describe, expect, it } from "vitest";
import {
  RECIPES,
  canAddIngredientToCauldron,
  findMatchingRecipe,
  getRecipeById,
} from "./recipes.js";

describe("potion recipes and matching", () => {
  it("looks up recipes by id", () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(4);
    expect(getRecipeById("phoenix_elixir")?.triggersSurge).toBe(true);
    expect(getRecipeById("unknown")).toBeUndefined();
  });

  it("matches recipes regardless of ingredient order", () => {
    expect(findMatchingRecipe(["crystal_dew", "moonleaf"])?.id).toBe("healing_draught");
    expect(findMatchingRecipe(["star_dust", "moonleaf", "emberroot"])?.id).toBe("phoenix_elixir");
    expect(findMatchingRecipe(["moonleaf"])).toBeNull();
    expect(findMatchingRecipe([])).toBeNull();
  });

  it("validates whether another ingredient can still form a known recipe", () => {
    expect(canAddIngredientToCauldron([], "moonleaf")).toBe(true);
    expect(canAddIngredientToCauldron(["moonleaf"], "emberroot")).toBe(true);
    expect(canAddIngredientToCauldron(["moonleaf", "emberroot"], "star_dust")).toBe(true);
    expect(canAddIngredientToCauldron(["moonleaf", "crystal_dew"], "emberroot")).toBe(false);
    expect(canAddIngredientToCauldron(["moonleaf"], "moonleaf")).toBe(false);
  });
});
