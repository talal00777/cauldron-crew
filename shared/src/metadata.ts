import type { IngredientId } from "./types.js";

export interface IngredientMeta {
  id: IngredientId;
  label: string;
  short: string;
  color: string;
}

export const INGREDIENT_META: Record<IngredientId, IngredientMeta> = {
  moonleaf: { id: "moonleaf", label: "Moonleaf", short: "ML", color: "#4ade80" },
  emberroot: { id: "emberroot", label: "Emberroot", short: "ER", color: "#fb923c" },
  crystal_dew: { id: "crystal_dew", label: "Crystal Dew", short: "CD", color: "#38bdf8" },
  star_dust: { id: "star_dust", label: "Star Dust", short: "SD", color: "#facc15" },
};
