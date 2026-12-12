export interface RecipeDef {
  id: string;
  name: string;
  ingredients: readonly string[];
  brewTimeSeconds: number;
  gold: number;
  triggersSurge: boolean;
}

export const RECIPES: readonly RecipeDef[] = [
  {
    id: "healing_draught",
    name: "Healing Draught",
    ingredients: ["moonleaf", "crystal_dew"],
    brewTimeSeconds: 3.5,
    gold: 100,
    triggersSurge: false,
  },
  {
    id: "flame_tonic",
    name: "Flame Tonic",
    ingredients: ["emberroot", "moonleaf"],
    brewTimeSeconds: 4.0,
    gold: 110,
    triggersSurge: false,
  },
  {
    id: "frost_elixir",
    name: "Frost Elixir",
    ingredients: ["crystal_dew", "star_dust"],
    brewTimeSeconds: 4.5,
    gold: 120,
    triggersSurge: false,
  },
  {
    id: "phoenix_elixir",
    name: "Phoenix Elixir",
    ingredients: ["moonleaf", "emberroot", "star_dust"],
    brewTimeSeconds: 5.5,
    gold: 220,
    triggersSurge: true,
  },
];

function sortedKey(items: readonly string[]): string {
  return [...items].sort().join("|");
}

export function getRecipeById(id: string): RecipeDef | undefined {
  return RECIPES.find((r) => r.id === id);
}

export function findMatchingRecipe(ingredients: readonly string[]): RecipeDef | null {
  if (ingredients.length === 0) return null;
  const key = sortedKey(ingredients);
  return RECIPES.find((r) => sortedKey(r.ingredients) === key) ?? null;
}

export function canAddIngredientToCauldron(
  current: readonly string[],
  nextIngredient: string,
): boolean {
  const candidate = [...current, nextIngredient];
  return RECIPES.some((recipe) => {
    if (candidate.length > recipe.ingredients.length) return false;
    const pool = [...recipe.ingredients];
    for (const item of candidate) {
      const idx = pool.indexOf(item);
      if (idx < 0) return false;
      pool.splice(idx, 1);
    }
    return true;
  });
}
