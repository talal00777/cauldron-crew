import type { Wing } from "./index.js";

export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 500;
export const COUNTER_X = 400;
export const COUNTER_HALF_WIDTH = 28;
export const PLAYER_RADIUS = 18;
export const PLAYER_SPEED = 220;
export const INTERACT_RANGE = 68;

export type IngredientId = "moonleaf" | "emberroot" | "crystal_dew" | "star_dust";
export type ItemKind = "raw" | "prepped" | "flask" | "potion";

export interface HeldItem {
  kind: ItemKind;
  id: string;
}

export interface PlayerInput {
  moveX: number;
  moveY: number;
  interact: boolean;
}

export type StationKind =
  "crate" | "mortar" | "counter" | "cauldron" | "bottle_rack" | "delivery" | "mana_valve" | "trash";

export interface StationDef {
  id: string;
  kind: StationKind;
  wing: Wing | "shared";
  x: number;
  y: number;
  label: string;
  ingredient?: IngredientId;
}

export const WORKSHOP_STATIONS: readonly StationDef[] = [
  // East Wing (gather & prep)
  {
    id: "crate_moonleaf",
    kind: "crate",
    wing: "east",
    x: 90,
    y: 90,
    label: "Moonleaf",
    ingredient: "moonleaf",
  },
  {
    id: "crate_emberroot",
    kind: "crate",
    wing: "east",
    x: 90,
    y: 195,
    label: "Emberroot",
    ingredient: "emberroot",
  },
  {
    id: "crate_crystal_dew",
    kind: "crate",
    wing: "east",
    x: 90,
    y: 300,
    label: "Crystal Dew",
    ingredient: "crystal_dew",
  },
  {
    id: "crate_star_dust",
    kind: "crate",
    wing: "east",
    x: 90,
    y: 405,
    label: "Star Dust",
    ingredient: "star_dust",
  },
  { id: "mortar_1", kind: "mortar", wing: "east", x: 235, y: 190, label: "Mortar" },
  { id: "east_valve", kind: "mana_valve", wing: "east", x: 305, y: 410, label: "East Valve" },
  { id: "trash_east", kind: "trash", wing: "east", x: 220, y: 410, label: "Trash" },

  // Shared Pass-Through Counter (divider)
  { id: "counter_0", kind: "counter", wing: "shared", x: COUNTER_X, y: 140, label: "Counter 1" },
  { id: "counter_1", kind: "counter", wing: "shared", x: COUNTER_X, y: 245, label: "Counter 2" },
  { id: "counter_2", kind: "counter", wing: "shared", x: COUNTER_X, y: 350, label: "Counter 3" },

  // West Wing (brew, bottle & deliver)
  { id: "cauldron_1", kind: "cauldron", wing: "west", x: 565, y: 190, label: "Cauldron" },
  { id: "bottle_rack", kind: "bottle_rack", wing: "west", x: 705, y: 115, label: "Bottles" },
  { id: "delivery_window", kind: "delivery", wing: "west", x: 705, y: 260, label: "Deliver" },
  { id: "west_valve", kind: "mana_valve", wing: "west", x: 495, y: 410, label: "West Valve" },
  { id: "trash_west", kind: "trash", wing: "west", x: 705, y: 410, label: "Trash" },
];

export function clampPlayerPosition(x: number, y: number, wing: Wing): { x: number; y: number } {
  const minX = wing === "east" ? PLAYER_RADIUS : COUNTER_X + COUNTER_HALF_WIDTH + PLAYER_RADIUS;
  const maxX =
    wing === "east" ? COUNTER_X - COUNTER_HALF_WIDTH - PLAYER_RADIUS : ARENA_WIDTH - PLAYER_RADIUS;
  const clampedX = Math.max(minX, Math.min(maxX, x));
  const clampedY = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, y));
  return { x: clampedX, y: clampedY };
}

export function sanitizePlayerInput(raw: Partial<PlayerInput> | null | undefined): PlayerInput {
  let moveX = typeof raw?.moveX === "number" && Number.isFinite(raw.moveX) ? raw.moveX : 0;
  let moveY = typeof raw?.moveY === "number" && Number.isFinite(raw.moveY) ? raw.moveY : 0;
  moveX = Math.max(-1, Math.min(1, moveX));
  moveY = Math.max(-1, Math.min(1, moveY));
  const mag = Math.hypot(moveX, moveY);
  if (mag > 1) {
    moveX /= mag;
    moveY /= mag;
  }
  return { moveX, moveY, interact: Boolean(raw?.interact) };
}

export function findNearestStation(
  x: number,
  y: number,
  wing: Wing,
  range = INTERACT_RANGE,
): StationDef | null {
  let best: StationDef | null = null;
  let bestDist = range;
  for (const st of WORKSHOP_STATIONS) {
    if (st.wing !== wing && st.wing !== "shared") continue;
    const d = Math.hypot(st.x - x, st.y - y);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}
