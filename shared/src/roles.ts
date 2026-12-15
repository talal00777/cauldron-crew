import type { Wing } from "./index.js";

export interface WingRoleInfo {
  title: string;
  hint: string;
}

export const WING_ROLES: Record<Wing, WingRoleInfo> = {
  east: {
    title: "East Gatherer",
    hint: "Grab raw ingredients, grind at the Mortar, place on the Counter, and hold East Valve on Surges.",
  },
  west: {
    title: "West Brewer",
    hint: "Take prepped items from the Counter, brew in the Cauldron, bottle, deliver, and hold West Valve on Surges.",
  },
};
