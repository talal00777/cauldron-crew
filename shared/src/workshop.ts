import { canAddIngredientToCauldron, findMatchingRecipe } from "./recipes.js";
import type { HeldItem, StationDef } from "./types.js";

export interface CounterSlotState {
  stationId: string;
  item: HeldItem | null;
}

export interface CauldronState {
  stationId: string;
  ingredients: string[];
  status: "idle" | "brewing" | "ready";
  brewRemainingSeconds: number;
  recipeId: string | null;
}

export interface InteractionResult {
  heldItem: HeldItem | null;
  counterSlots: CounterSlotState[];
  cauldron: CauldronState;
  deliveredRecipeId: string | null;
  triggerSurge: boolean;
  changed: boolean;
}

export function createInitialCounters(): CounterSlotState[] {
  return [
    { stationId: "counter_0", item: null },
    { stationId: "counter_1", item: null },
    { stationId: "counter_2", item: null },
  ];
}

export function createInitialCauldron(): CauldronState {
  return {
    stationId: "cauldron_1",
    ingredients: [],
    status: "idle",
    brewRemainingSeconds: 0,
    recipeId: null,
  };
}

export function tickCauldron(cauldron: CauldronState, dtSeconds: number): CauldronState {
  if (cauldron.status !== "brewing") return cauldron;
  const remaining = Math.max(0, cauldron.brewRemainingSeconds - dtSeconds);
  if (remaining <= 0) {
    return { ...cauldron, status: "ready", brewRemainingSeconds: 0 };
  }
  return { ...cauldron, brewRemainingSeconds: remaining };
}

export function applyStationInteraction(params: {
  station: StationDef;
  heldItem: HeldItem | null;
  counterSlots: readonly CounterSlotState[];
  cauldron: CauldronState;
}): InteractionResult {
  const { station, heldItem, cauldron } = params;
  const counterSlots = params.counterSlots.map((slot) => ({
    stationId: slot.stationId,
    item: slot.item ? { ...slot.item } : null,
  }));
  const nextCauldron: CauldronState = {
    ...cauldron,
    ingredients: [...cauldron.ingredients],
  };

  const noop = (): InteractionResult => ({
    heldItem,
    counterSlots,
    cauldron: nextCauldron,
    deliveredRecipeId: null,
    triggerSurge: false,
    changed: false,
  });

  if (station.kind === "crate" && !heldItem && station.ingredient) {
    return {
      heldItem: { kind: "raw", id: station.ingredient },
      counterSlots,
      cauldron: nextCauldron,
      deliveredRecipeId: null,
      triggerSurge: false,
      changed: true,
    };
  }

  if (station.kind === "mortar" && heldItem?.kind === "raw") {
    return {
      heldItem: { kind: "prepped", id: heldItem.id },
      counterSlots,
      cauldron: nextCauldron,
      deliveredRecipeId: null,
      triggerSurge: false,
      changed: true,
    };
  }

  if (station.kind === "counter") {
    const slot = counterSlots.find((s) => s.stationId === station.id);
    if (!slot) return noop();
    if (!heldItem && slot.item) {
      const picked = slot.item;
      slot.item = null;
      return {
        heldItem: picked,
        counterSlots,
        cauldron: nextCauldron,
        deliveredRecipeId: null,
        triggerSurge: false,
        changed: true,
      };
    }
    if (heldItem?.kind === "prepped" && !slot.item) {
      slot.item = { ...heldItem };
      return {
        heldItem: null,
        counterSlots,
        cauldron: nextCauldron,
        deliveredRecipeId: null,
        triggerSurge: false,
        changed: true,
      };
    }
    return noop();
  }

  if (station.kind === "bottle_rack" && !heldItem) {
    return {
      heldItem: { kind: "flask", id: "empty_flask" },
      counterSlots,
      cauldron: nextCauldron,
      deliveredRecipeId: null,
      triggerSurge: false,
      changed: true,
    };
  }

  if (station.kind === "cauldron") {
    if (
      heldItem?.kind === "prepped" &&
      (nextCauldron.status === "idle" || nextCauldron.status === "brewing") &&
      canAddIngredientToCauldron(nextCauldron.ingredients, heldItem.id)
    ) {
      nextCauldron.ingredients.push(heldItem.id);
      const matched = findMatchingRecipe(nextCauldron.ingredients);
      let triggerSurge = false;
      if (matched) {
        nextCauldron.status = "brewing";
        nextCauldron.brewRemainingSeconds = matched.brewTimeSeconds;
        nextCauldron.recipeId = matched.id;
        triggerSurge = matched.triggersSurge;
      }
      return {
        heldItem: null,
        counterSlots,
        cauldron: nextCauldron,
        deliveredRecipeId: null,
        triggerSurge,
        changed: true,
      };
    }

    if (heldItem?.kind === "flask" && nextCauldron.status === "ready" && nextCauldron.recipeId) {
      const potionId = nextCauldron.recipeId;
      return {
        heldItem: { kind: "potion", id: potionId },
        counterSlots,
        cauldron: createInitialCauldron(),
        deliveredRecipeId: null,
        triggerSurge: false,
        changed: true,
      };
    }
    return noop();
  }

  if (station.kind === "delivery" && heldItem?.kind === "potion") {
    return {
      heldItem: null,
      counterSlots,
      cauldron: nextCauldron,
      deliveredRecipeId: heldItem.id,
      triggerSurge: false,
      changed: true,
    };
  }

  if (station.kind === "trash" && heldItem) {
    return {
      heldItem: null,
      counterSlots,
      cauldron: nextCauldron,
      deliveredRecipeId: null,
      triggerSurge: false,
      changed: true,
    };
  }

  return noop();
}
