import { describe, expect, it } from "vitest";
import { RECIPES } from "./recipes.js";
import { formatRecipeHint } from "./recipeHints.js";

describe("recipe ingredient hint formatter", () => {
  it("formats compact badge combinations for every core recipe", () => {
    expect(formatRecipeHint("healing_draught")).toBe("ML + CD");
    expect(formatRecipeHint("phoenix_elixir")).toBe("ML + ER + SD");
    expect(formatRecipeHint("unknown")).toBe("");
    for (const r of RECIPES) {
      expect(formatRecipeHint(r.id).length).toBeGreaterThan(2);
    }
  });
});
