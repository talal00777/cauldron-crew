import type { Wing } from "./index.js";
import { clampPlayerPosition } from "./types.js";

const EAST_SPAWNS: readonly { x: number; y: number }[] = [
  { x: 180, y: 150 },
  { x: 180, y: 310 },
  { x: 280, y: 150 },
  { x: 280, y: 310 },
];

const WEST_SPAWNS: readonly { x: number; y: number }[] = [
  { x: 520, y: 150 },
  { x: 520, y: 310 },
  { x: 620, y: 150 },
  { x: 620, y: 310 },
];

export function getSpawnPosition(wing: Wing, slotIndex: number): { x: number; y: number } {
  const list = wing === "east" ? EAST_SPAWNS : WEST_SPAWNS;
  const pick = list[Math.abs(slotIndex) % list.length] ?? {
    x: wing === "east" ? 180 : 520,
    y: 250,
  };
  return clampPlayerPosition(pick.x, pick.y, wing);
}
