import { canAddIngredientToCauldron } from "@cauldron-crew/shared";

export interface VisualToken {
  code: string;
  color: string;
  label: string;
  cssKey: string;
}

export const INGREDIENT_VISUALS: Readonly<Record<string, VisualToken>> = {
  moonleaf: { code: "ML", color: "#34d399", label: "Moonleaf", cssKey: "moonleaf" },
  emberroot: { code: "ER", color: "#fb923c", label: "Emberroot", cssKey: "emberroot" },
  crystal_dew: { code: "CD", color: "#38bdf8", label: "Crystal Dew", cssKey: "crystal-dew" },
  star_dust: { code: "SD", color: "#facc15", label: "Star Dust", cssKey: "star-dust" },
};

export const POTION_VISUALS: Readonly<Record<string, VisualToken>> = {
  healing_draught: {
    code: "HD",
    color: "#4ade80",
    label: "Healing Draught",
    cssKey: "healing-draught",
  },
  flame_tonic: { code: "FT", color: "#f97316", label: "Flame Tonic", cssKey: "flame-tonic" },
  frost_elixir: { code: "FE", color: "#60a5fa", label: "Frost Elixir", cssKey: "frost-elixir" },
  phoenix_elixir: {
    code: "PX",
    color: "#f43f5e",
    label: "Phoenix Elixir",
    cssKey: "phoenix-elixir",
  },
};

function titleize(id: string): string {
  return id
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function fallbackCode(id: string): string {
  const parts = id.split("_").filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return id.slice(0, 2).toUpperCase() || "?";
}

export function getIngredientVisual(id: string): VisualToken {
  return (
    INGREDIENT_VISUALS[id] ?? {
      code: fallbackCode(id),
      color: "#c084fc",
      label: titleize(id),
      cssKey: "default",
    }
  );
}

export function getPotionVisual(id: string): VisualToken {
  return (
    POTION_VISUALS[id] ?? {
      code: fallbackCode(id),
      color: "#c084fc",
      label: titleize(id),
      cssKey: "default",
    }
  );
}

export interface ItemBadge {
  code: string;
  color: string;
  label: string;
  kind: string;
}

export function getItemBadge(kind: string, id: string): ItemBadge | null {
  if (!kind || !id) return null;
  if (kind === "flask") {
    return { code: "FL", color: "#a5f3fc", label: "Flask", kind };
  }
  if (kind === "potion") {
    const v = getPotionVisual(id);
    return { code: v.code, color: v.color, label: v.label, kind };
  }
  const v = getIngredientVisual(id);
  return { code: v.code, color: v.color, label: v.label, kind };
}

export type StationHighlight = "none" | "action" | "ready" | "urgent";

export interface HighlightPlayer {
  wing: "east" | "west";
  heldKind: string;
  heldId: string;
}

export interface HighlightStation {
  id: string;
  kind: string;
  wing?: "east" | "west" | "shared";
}

export function getStationHighlight(params: {
  station: HighlightStation;
  localPlayer: HighlightPlayer | null;
  counterSlots: readonly { stationId: string; itemKind: string; itemId: string }[];
  cauldron: { status: string; ingredients: readonly string[] };
  surgeActive: boolean;
}): StationHighlight {
  const { station, localPlayer, counterSlots, cauldron, surgeActive } = params;
  if (!localPlayer) return "none";

  if (surgeActive && station.kind === "mana_valve" && station.wing === localPlayer.wing) {
    return "urgent";
  }

  const { wing, heldKind, heldId } = localPlayer;

  if (wing === "east") {
    if (heldKind === "raw" && station.kind === "mortar") return "action";
    if (heldKind === "prepped" && station.kind === "counter") {
      const slot = counterSlots.find((s) => s.stationId === station.id);
      if (slot && !slot.itemId) return "action";
    }
    return "none";
  }

  // West wing cues
  if (heldKind === "potion" && station.kind === "delivery") return "ready";
  if (heldKind === "flask" && station.kind === "cauldron" && cauldron.status === "ready") {
    return "ready";
  }
  if (
    heldKind === "prepped" &&
    station.kind === "cauldron" &&
    (cauldron.status === "idle" || cauldron.status === "brewing") &&
    canAddIngredientToCauldron(cauldron.ingredients, heldId)
  ) {
    return "action";
  }
  if (!heldKind && station.kind === "bottle_rack" && cauldron.status === "ready") {
    return "ready";
  }
  if (!heldKind && station.kind === "counter") {
    const slot = counterSlots.find((s) => s.stationId === station.id);
    if (slot?.itemKind === "prepped" && slot.itemId) return "action";
  }
  return "none";
}

export type UrgencyLevel = "ok" | "warn" | "urgent";

export function getOrderUrgency(
  remainingSeconds: number,
  maxSeconds: number,
): { ratio: number; level: UrgencyLevel } {
  const safeMax = maxSeconds > 0 ? maxSeconds : 1;
  const ratio = Math.max(0, Math.min(1, remainingSeconds / safeMax));
  if (ratio <= 0.22) return { ratio, level: "urgent" };
  if (ratio <= 0.45) return { ratio, level: "warn" };
  return { ratio, level: "ok" };
}

export function didStabilizeSurge(prevCount: number | null, nextCount: number): boolean {
  return prevCount !== null && nextCount > prevCount;
}
