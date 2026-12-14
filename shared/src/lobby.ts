import type { Wing } from "./index.js";

export function pickBalancedWing(wings: readonly Wing[]): Wing {
  let east = 0;
  let west = 0;
  for (const w of wings) {
    if (w === "east") east += 1;
    else west += 1;
  }
  return east <= west ? "east" : "west";
}

export function hasBalancedWings(wings: readonly Wing[]): boolean {
  return wings.includes("east") && wings.includes("west");
}
