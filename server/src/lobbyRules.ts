import { MAX_PLAYERS, MIN_PLAYERS, type Wing } from "@cauldron-crew/shared";

export interface LobbySeat {
  id: string;
  wing: Wing;
  isBot: boolean;
}

export function canStartRound(seats: readonly LobbySeat[]): { ok: boolean; reason?: string } {
  if (seats.length < MIN_PLAYERS) {
    return {
      ok: false,
      reason: `Need at least ${MIN_PLAYERS} crew members (add a bot or invite a friend).`,
    };
  }
  if (seats.length > MAX_PLAYERS) {
    return { ok: false, reason: `Maximum ${MAX_PLAYERS} crew members allowed.` };
  }
  const hasEast = seats.some((s) => s.wing === "east");
  const hasWest = seats.some((s) => s.wing === "west");
  if (!hasEast || !hasWest) {
    return { ok: false, reason: "Both East and West wings must have at least one crew member." };
  }
  return { ok: true };
}
