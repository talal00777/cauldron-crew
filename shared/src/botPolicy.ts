import type { Wing } from "./index.js";

export interface BotInput {
  moveX: number;
  moveY: number;
  interact: boolean;
}

export interface BotStationView {
  id: string;
  kind: string;
  wing: Wing | "shared";
  x: number;
  y: number;
  ingredient?: string;
}

export interface BotPlayerView {
  id: string;
  wing: Wing;
  x: number;
  y: number;
  heldItem: { kind: string; id: string } | null;
}

export interface BotCounterSlotView {
  stationId: string;
  item: { kind: string; id: string } | null;
}

export interface BotCauldronView {
  stationId: string;
  ingredients: readonly string[];
  status: "idle" | "brewing" | "ready";
}

export interface BotOrderView {
  recipeId: string;
  requiredIngredients?: readonly string[];
}

export interface BotWorldSnapshot {
  activeSurge?: { active: boolean; remainingSeconds: number; progressSeconds: number } | null;
  stations: readonly BotStationView[];
  players: readonly BotPlayerView[];
  orders: readonly BotOrderView[];
  counterSlots: readonly BotCounterSlotView[];
  cauldrons: readonly BotCauldronView[];
}

const DEFAULT_RECIPE_INGREDIENTS: Record<string, readonly string[]> = {
  healing_draught: ["moonleaf", "crystal_dew"],
  flame_tonic: ["emberroot", "moonleaf"],
  frost_elixir: ["crystal_dew", "star_dust"],
  phoenix_elixir: ["moonleaf", "emberroot", "star_dust"],
};

const STOP_DIST = 44;
const COUNTER_STOP_DIST = 54;

function moveToward(
  px: number,
  py: number,
  tx: number,
  ty: number,
  interactWhenClose = true,
  stopDist = STOP_DIST,
): BotInput {
  const dx = tx - px;
  const dy = ty - py;
  const dist = Math.hypot(dx, dy);
  if (dist <= stopDist) {
    return { moveX: 0, moveY: 0, interact: interactWhenClose };
  }
  return { moveX: dx / dist, moveY: dy / dist, interact: false };
}

function findStation(
  stations: readonly BotStationView[],
  predicate: (s: BotStationView) => boolean,
): BotStationView | undefined {
  return stations.find(predicate);
}

function getNeededIngredients(snapshot: BotWorldSnapshot): string[] {
  const needed: string[] = [];
  for (const order of snapshot.orders) {
    const reqs = order.requiredIngredients ?? DEFAULT_RECIPE_INGREDIENTS[order.recipeId] ?? [];
    needed.push(...reqs);
  }
  const available: string[] = [];
  for (const slot of snapshot.counterSlots) {
    if (slot.item?.kind === "prepped") available.push(slot.item.id);
  }
  for (const c of snapshot.cauldrons) {
    available.push(...c.ingredients);
  }
  for (const p of snapshot.players) {
    if (p.heldItem && (p.heldItem.kind === "raw" || p.heldItem.kind === "prepped")) {
      available.push(p.heldItem.id);
    }
  }
  for (const have of available) {
    const idx = needed.indexOf(have);
    if (idx >= 0) needed.splice(idx, 1);
  }
  return needed;
}

export function decideBotInput(snapshot: BotWorldSnapshot, botId: string): BotInput {
  const bot = snapshot.players.find((p) => p.id === botId);
  if (!bot) return { moveX: 0, moveY: 0, interact: false };

  // Priority 1: Always rush to own wing's Mana Valve during an active Mana Surge.
  if (snapshot.activeSurge?.active) {
    const valve = findStation(
      snapshot.stations,
      (s) => s.kind === "mana_valve" && s.wing === bot.wing,
    );
    if (valve) {
      return moveToward(bot.x, bot.y, valve.x, valve.y, true);
    }
  }

  if (bot.wing === "east") {
    return decideEastBot(snapshot, bot);
  }
  return decideWestBot(snapshot, bot);
}

function decideEastBot(snapshot: BotWorldSnapshot, bot: BotPlayerView): BotInput {
  if (bot.heldItem?.kind === "prepped") {
    const emptySlot = snapshot.counterSlots.find((s) => s.item === null);
    const counter = emptySlot
      ? findStation(snapshot.stations, (s) => s.id === emptySlot.stationId)
      : findStation(snapshot.stations, (s) => s.kind === "counter");
    if (counter) return moveToward(bot.x, bot.y, counter.x, counter.y, true, COUNTER_STOP_DIST);
    return { moveX: 0, moveY: 0, interact: false };
  }

  if (bot.heldItem?.kind === "raw") {
    const mortar = findStation(snapshot.stations, (s) => s.kind === "mortar");
    if (mortar) return moveToward(bot.x, bot.y, mortar.x, mortar.y, true);
    return { moveX: 0, moveY: 0, interact: false };
  }

  const missing = getNeededIngredients(snapshot);
  const nextIngredient = missing[0];
  if (!nextIngredient) return { moveX: 0, moveY: 0, interact: false };

  const crate = findStation(
    snapshot.stations,
    (s) =>
      s.kind === "crate" && (s.ingredient === nextIngredient || s.id === `crate_${nextIngredient}`),
  );
  if (crate) return moveToward(bot.x, bot.y, crate.x, crate.y, true);
  return { moveX: 0, moveY: 0, interact: false };
}

function decideWestBot(snapshot: BotWorldSnapshot, bot: BotPlayerView): BotInput {
  const cauldron = snapshot.cauldrons[0];
  const cauldronStation = findStation(snapshot.stations, (s) => s.kind === "cauldron");

  if (bot.heldItem?.kind === "potion") {
    const delivery = findStation(snapshot.stations, (s) => s.kind === "delivery");
    if (delivery) return moveToward(bot.x, bot.y, delivery.x, delivery.y, true);
  }

  if (bot.heldItem?.kind === "flask" && cauldron?.status === "ready" && cauldronStation) {
    return moveToward(bot.x, bot.y, cauldronStation.x, cauldronStation.y, true);
  }

  if (bot.heldItem?.kind === "prepped" && cauldronStation) {
    return moveToward(bot.x, bot.y, cauldronStation.x, cauldronStation.y, true);
  }

  if (!bot.heldItem && cauldron?.status === "ready") {
    const rack = findStation(snapshot.stations, (s) => s.kind === "bottle_rack");
    if (rack) return moveToward(bot.x, bot.y, rack.x, rack.y, true);
  }

  if (!bot.heldItem && cauldron?.status !== "brewing") {
    const readySlot = snapshot.counterSlots.find((s) => s.item?.kind === "prepped");
    if (readySlot) {
      const counter = findStation(snapshot.stations, (s) => s.id === readySlot.stationId);
      if (counter) return moveToward(bot.x, bot.y, counter.x, counter.y, true, COUNTER_STOP_DIST);
    }
  }

  return { moveX: 0, moveY: 0, interact: false };
}
