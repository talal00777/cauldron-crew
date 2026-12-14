export const GAME_NAME = "Cauldron Crew";
export const MAX_PLAYERS = 4;
export const MIN_PLAYERS = 2;
export const SERVER_TICK_RATE_HZ = 20;

export type Wing = "east" | "west";

export interface HealthPayload {
  status: "ok";
  service: string;
  uptimeSeconds: number;
}

export function createHealthPayload(uptimeSeconds: number): HealthPayload {
  return {
    status: "ok",
    service: "cauldron-crew",
    uptimeSeconds: Math.max(0, Math.floor(uptimeSeconds)),
  };
}

export * from "./types.js";
export * from "./recipes.js";
export * from "./scoring.js";
export * from "./orders.js";
export * from "./surge.js";
export * from "./workshop.js";
export * from "./botPolicy.js";
