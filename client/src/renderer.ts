import { INTERACT_RANGE, getRecipeById } from "@cauldron-crew/shared";
import {
  getIngredientVisual,
  getItemBadge,
  getPotionVisual,
  getStationHighlight,
  type StationHighlight,
} from "./visuals.js";

export interface RenderStation {
  id: string;
  kind: string;
  wing?: "east" | "west" | "shared";
  x: number;
  y: number;
  label: string;
  ingredient?: string;
}

export interface RenderPlayer {
  id: string;
  name: string;
  wing: "east" | "west";
  isBot: boolean;
  x: number;
  y: number;
  heldKind: string;
  heldId: string;
}

export interface RenderCounter {
  stationId: string;
  itemKind: string;
  itemId: string;
}

export interface RenderCauldron {
  status: string;
  ingredients: readonly string[];
  brewRemainingSeconds: number;
  recipeId: string;
}

export interface RenderSurge {
  active: boolean;
  remainingSeconds: number;
  progressSeconds: number;
  requiredSeconds: number;
  eastHolding: boolean;
  westHolding: boolean;
}

export interface RenderSceneState {
  stations: readonly RenderStation[];
  players: readonly RenderPlayer[];
  counters: readonly RenderCounter[];
  cauldron: RenderCauldron;
  surge: RenderSurge;
  localPlayerId: string | null;
}

const STATION_FILL: Record<string, { top: string; bottom: string; rim: string }> = {
  crate: { top: "#284237", bottom: "#1c3027", rim: "#5b8a72" },
  mortar: { top: "#4c3b63", bottom: "#352847", rim: "#a78bfa" },
  counter: { top: "#7c5230", bottom: "#5c3b20", rim: "#d6a46c" },
  cauldron: { top: "#233c63", bottom: "#172945", rim: "#60a5fa" },
  bottle_rack: { top: "#295561", bottom: "#1b3b44", rim: "#67e8f9" },
  delivery: { top: "#7d5418", bottom: "#593a0e", rim: "#fbbf24" },
  mana_valve: { top: "#6e2242", bottom: "#4a152b", rim: "#f472b6" },
  trash: { top: "#383a47", bottom: "#262833", rim: "#94a3b8" },
};

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFloor(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const mid = width / 2;

  // East Wing (subtle sage-slate stone)
  const eastGrad = ctx.createLinearGradient(0, 0, mid, height);
  eastGrad.addColorStop(0, "#172326");
  eastGrad.addColorStop(1, "#121c20");
  ctx.fillStyle = eastGrad;
  ctx.fillRect(0, 0, mid, height);

  // West Wing (subtle plum-indigo stone)
  const westGrad = ctx.createLinearGradient(mid, 0, width, height);
  westGrad.addColorStop(0, "#1c192b");
  westGrad.addColorStop(1, "#151323");
  ctx.fillStyle = westGrad;
  ctx.fillRect(mid, 0, mid, height);

  // Subtle stone tile grid
  const tile = 40;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.beginPath();
  for (let x = tile; x < width; x += tile) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = tile; y < height; y += tile) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Warm ambient rugs/zones
  ctx.fillStyle = "rgba(52, 211, 153, 0.045)";
  roundedRect(ctx, 185, 130, 100, 120, 18);
  ctx.fill();
  ctx.fillStyle = "rgba(96, 165, 250, 0.05)";
  roundedRect(ctx, 515, 130, 100, 120, 18);
  ctx.fill();

  // Center Pass-Through Counter timber divider
  const woodGrad = ctx.createLinearGradient(mid - 28, 0, mid + 28, 0);
  woodGrad.addColorStop(0, "#472c18");
  woodGrad.addColorStop(0.5, "#6b4426");
  woodGrad.addColorStop(1, "#3f2614");
  ctx.fillStyle = woodGrad;
  ctx.fillRect(mid - 28, 0, 56, height);

  ctx.strokeStyle = "#9c6a3e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mid - 27, 0);
  ctx.lineTo(mid - 27, height);
  ctx.moveTo(mid + 27, 0);
  ctx.lineTo(mid + 27, height);
  ctx.stroke();

  // Subtle plank seams
  ctx.strokeStyle = "rgba(20, 10, 4, 0.32)";
  ctx.lineWidth = 1;
  for (let y = 24; y < height; y += 36) {
    ctx.beginPath();
    ctx.moveTo(mid - 26, y);
    ctx.lineTo(mid + 26, y);
    ctx.stroke();
  }

  // Wing header pills
  drawWingBanner(ctx, width * 0.23, 22, "EAST WING · GATHER & PREP", "#34d399");
  drawWingBanner(ctx, width * 0.77, 22, "WEST WING · BREW & DELIVER", "#60a5fa");
}

function drawWingBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  accent: string,
): void {
  ctx.font = "700 11px system-ui, -apple-system, sans-serif";
  const w = ctx.measureText(text).width + 24;
  roundedRect(ctx, cx - w / 2, cy - 11, w, 22, 11);
  ctx.fillStyle = "rgba(15, 23, 42, 0.68)";
  ctx.fill();
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 0.5);
}

function drawBadgeToken(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  code: string,
  color: string,
  radius = 12,
  dashed = false,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  if (dashed) ctx.setLineDash([3, 2]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = color;
  ctx.font = `800 ${Math.max(8, Math.round(radius * 0.82))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(code, x, y + 0.5);
  ctx.restore();
}

function drawStationIcon(
  ctx: CanvasRenderingContext2D,
  st: RenderStation,
  scene: RenderSceneState,
  pulse: number,
): void {
  const { x, y, kind } = st;
  if (kind === "crate") {
    const ingId = st.ingredient ?? st.id.replace(/^crate_/, "");
    const vis = getIngredientVisual(ingId);
    drawBadgeToken(ctx, x, y - 5, vis.code, vis.color, 12, true);
    return;
  }

  if (kind === "mortar") {
    ctx.strokeStyle = "#ddd6fe";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 10);
    ctx.lineTo(x + 11, y - 17);
    ctx.stroke();
    ctx.fillStyle = "#c4b5fd";
    ctx.beginPath();
    ctx.arc(x, y - 6, 10, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (kind === "cauldron") {
    const isReady = scene.cauldron.status === "ready";
    const isBrewing = scene.cauldron.status === "brewing";
    const potionColor = scene.cauldron.recipeId
      ? getPotionVisual(scene.cauldron.recipeId).color
      : "#60a5fa";
    // Pot rim & liquid
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x, y - 4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isReady ? "#4ade80" : isBrewing ? potionColor : "#334155";
    ctx.beginPath();
    ctx.arc(x, y - 4, 9.5, 0, Math.PI * 2);
    ctx.fill();

    if (isBrewing || isReady) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(x - 3, y - 6 - pulse * 2, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 3 - (1 - pulse) * 2.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (kind === "bottle_rack") {
    ctx.strokeStyle = "#a5f3fc";
    ctx.fillStyle = "rgba(165, 243, 252, 0.25)";
    ctx.lineWidth = 1.6;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.arc(x + dx, y - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(x + dx - 1.5, y - 11, 3, 4);
    }
    return;
  }

  if (kind === "delivery") {
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 6);
    ctx.lineTo(x + 2, y - 6);
    ctx.lineTo(x + 2, y - 12);
    ctx.lineTo(x + 12, y - 4);
    ctx.lineTo(x + 2, y + 4);
    ctx.lineTo(x + 2, y - 2);
    ctx.lineTo(x - 10, y - 2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (kind === "mana_valve") {
    const active = scene.surge.active;
    const isEast = st.wing === "east" || st.id.includes("east");
    const held = active && (isEast ? scene.surge.eastHolding : scene.surge.westHolding);
    ctx.strokeStyle = held ? "#4ade80" : active ? "#fde047" : "#f9a8d4";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y - 5, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 5);
    ctx.lineTo(x + 8, y - 5);
    ctx.moveTo(x, y - 13);
    ctx.lineTo(x, y + 3);
    ctx.stroke();
    return;
  }

  if (kind === "trash") {
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x - 7, y - 11, 14, 12);
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 11);
    ctx.lineTo(x + 10, y - 11);
    ctx.moveTo(x - 3, y - 8);
    ctx.lineTo(x - 3, y - 2);
    ctx.moveTo(x + 3, y - 8);
    ctx.lineTo(x + 3, y - 2);
    ctx.stroke();
  }
}

function getHighlightStroke(
  highlight: StationHighlight,
  pulse: number,
): { color: string; width: number } | null {
  if (highlight === "urgent") {
    return { color: `rgba(253, 224, 71, ${(0.7 + pulse * 0.3).toFixed(2)})`, width: 3.5 };
  }
  if (highlight === "ready") {
    return { color: `rgba(74, 222, 128, ${(0.75 + pulse * 0.25).toFixed(2)})`, width: 3.5 };
  }
  if (highlight === "action") {
    return { color: `rgba(251, 191, 36, ${(0.7 + pulse * 0.3).toFixed(2)})`, width: 3 };
  }
  return null;
}

function findNearestLocalStation(
  stations: readonly RenderStation[],
  local: RenderPlayer | null,
): string | null {
  if (!local) return null;
  let bestId: string | null = null;
  let bestDist = INTERACT_RANGE;
  for (const st of stations) {
    if (st.wing && st.wing !== local.wing && st.wing !== "shared") continue;
    const d = Math.hypot(st.x - local.x, st.y - local.y);
    if (d <= bestDist) {
      bestDist = d;
      bestId = st.id;
    }
  }
  return bestId;
}

export function renderWorkshopCanvas(ctx: CanvasRenderingContext2D, scene: RenderSceneState): void {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  const pulse = 0.5 + 0.5 * Math.sin(now / 220);

  const localPlayer = scene.players.find((p) => p.id === scene.localPlayerId) ?? null;
  const nearestId = findNearestLocalStation(scene.stations, localPlayer);

  drawFloor(ctx, width, height);

  // Stations
  for (const st of scene.stations) {
    const isCounter = st.kind === "counter";
    const isCauldron = st.kind === "cauldron";
    const w = isCounter ? 48 : isCauldron ? 76 : 70;
    const h = isCounter ? 48 : isCauldron ? 54 : 50;
    const left = st.x - w / 2;
    const top = st.y - h / 2;

    const palette = STATION_FILL[st.kind] ?? { top: "#475569", bottom: "#334155", rim: "#cbd5e1" };
    const isValveSurge = st.kind === "mana_valve" && scene.surge.active;
    const highlight = getStationHighlight({
      station: st,
      localPlayer,
      counterSlots: scene.counters,
      cauldron: scene.cauldron,
      surgeActive: scene.surge.active,
    });
    const isNearest = st.id === nearestId;

    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    roundedRect(ctx, left + 2, top + 4, w, h, 10);
    ctx.fill();

    // Soft highlight halo
    const hl = getHighlightStroke(highlight, pulse);
    if (hl) {
      ctx.save();
      ctx.strokeStyle = hl.color;
      ctx.lineWidth = hl.width + 3;
      ctx.globalAlpha = 0.25 + pulse * 0.2;
      roundedRect(ctx, left - 3, top - 3, w + 6, h + 6, 13);
      ctx.stroke();
      ctx.restore();
    }

    // Station body
    const grad = ctx.createLinearGradient(left, top, left, top + h);
    if (isValveSurge) {
      grad.addColorStop(0, "#be123c");
      grad.addColorStop(1, "#881337");
    } else {
      grad.addColorStop(0, palette.top);
      grad.addColorStop(1, palette.bottom);
    }
    roundedRect(ctx, left, top, w, h, 10);
    ctx.fillStyle = grad;
    ctx.fill();

    // Top inner highlight bevel
    ctx.strokeStyle = hl ? hl.color : isNearest ? "#f8fafc" : palette.rim;
    ctx.lineWidth = hl ? hl.width : isNearest ? 2.5 : 1.5;
    ctx.stroke();

    if (isCounter) {
      const slot = scene.counters.find((c) => c.stationId === st.id);
      if (slot?.itemId) {
        const vis = getIngredientVisual(slot.itemId);
        drawBadgeToken(ctx, st.x, st.y - 2, vis.code, vis.color, 13, false);
        ctx.fillStyle = "#fef3c7";
        ctx.font = "600 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("PREP", st.x, st.y + 17);
      } else {
        // Empty recessed tray circle
        ctx.beginPath();
        ctx.arc(st.x, st.y - 2, 12, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#d6a46c";
        ctx.font = "600 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(st.label.replace("Counter ", "#"), st.x, st.y + 17);
      }
    } else {
      drawStationIcon(ctx, st, scene, pulse);
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.label, st.x, st.y + h / 2 - 9);
    }

    // Cauldron ingredients / brew progress pill above station
    if (isCauldron) {
      drawCauldronOverlay(ctx, st.x, top - 10, scene.cauldron);
    }

    // Mana valve hold checkmark during surge
    if (isValveSurge) {
      const isEast = st.wing === "east" || st.id.includes("east");
      const held = isEast ? scene.surge.eastHolding : scene.surge.westHolding;
      ctx.fillStyle = held ? "#4ade80" : "#fde047";
      ctx.font = "800 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(held ? "HELD ✓" : "HOLD [E]", st.x, top - 10);
    } else if (isNearest) {
      // Compact [E] keycap hint above nearest interactable station
      const py = isCauldron && scene.cauldron.ingredients.length > 0 ? top - 30 : top - 11;
      roundedRect(ctx, st.x - 13, py - 8, 26, 16, 4);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("E", st.x, py + 0.5);
    }
  }

  // Players
  for (const p of scene.players) {
    drawPlayer(ctx, p, p.id === scene.localPlayerId);
  }

  // Active Mana Surge pulsing vignette & bottom progress bar
  if (scene.surge.active) {
    drawSurgeOverlay(ctx, width, height, scene.surge, pulse);
  }
}

function drawCauldronOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cauldron: RenderCauldron,
): void {
  if (cauldron.status === "ready") {
    roundedRect(ctx, cx - 34, cy - 10, 68, 18, 9);
    ctx.fillStyle = "#16a34a";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("READY!", cx, cy - 0.5);
    return;
  }

  if (cauldron.status === "brewing") {
    const recipe = cauldron.recipeId ? getRecipeById(cauldron.recipeId) : undefined;
    const total = recipe?.brewTimeSeconds ?? 4;
    const progress = Math.max(0, Math.min(1, 1 - cauldron.brewRemainingSeconds / total));
    const bw = 68;
    roundedRect(ctx, cx - bw / 2, cy - 10, bw, 16, 8);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.strokeStyle = "#60a5fa";
    ctx.lineWidth = 1;
    ctx.stroke();

    if (progress > 0.02) {
      roundedRect(ctx, cx - bw / 2 + 2, cy - 8, (bw - 4) * progress, 12, 6);
      ctx.fillStyle = cauldron.recipeId ? getPotionVisual(cauldron.recipeId).color : "#38bdf8";
      ctx.fill();
    }
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${cauldron.brewRemainingSeconds.toFixed(1)}s`, cx, cy - 1.5);
    return;
  }

  if (cauldron.ingredients.length > 0) {
    const spacing = 22;
    const startX = cx - ((cauldron.ingredients.length - 1) * spacing) / 2;
    cauldron.ingredients.forEach((ingId, idx) => {
      const vis = getIngredientVisual(ingId);
      drawBadgeToken(ctx, startX + idx * spacing, cy - 2, vis.code, vis.color, 9, false);
    });
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: RenderPlayer, isLocal: boolean): void {
  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Local player golden halo ring
  if (isLocal) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 23, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Cloak body
  const bodyGrad = ctx.createRadialGradient(p.x - 5, p.y - 6, 3, p.x, p.y, 19);
  if (p.wing === "east") {
    bodyGrad.addColorStop(0, "#6ee7b7");
    bodyGrad.addColorStop(1, "#059669");
  } else {
    bodyGrad.addColorStop(0, "#93c5fd");
    bodyGrad.addColorStop(1, "#2563eb");
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = isLocal ? 2.8 : 1.8;
  ctx.strokeStyle = isLocal ? "#fde047" : "#f8fafc";
  ctx.stroke();

  // Pointed wizard hat emblem (human) or visor (bot)
  if (p.isBot) {
    roundedRect(ctx, p.x - 8, p.y - 5, 16, 9, 4);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(p.x - 5, p.y - 2, 3, 3);
    ctx.fillRect(p.x + 2, p.y - 2, 3, 3);
  } else {
    ctx.fillStyle = "#1e1b4b";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 11);
    ctx.lineTo(p.x - 9, p.y + 4);
    ctx.lineTo(p.x + 9, p.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(p.x - 6, p.y + 1, 12, 2);
  }

  // Nameplate pill
  const label = p.isBot ? `BOT · ${p.name}` : isLocal ? `${p.name} (You)` : p.name;
  ctx.font = "700 10px system-ui, sans-serif";
  const nw = ctx.measureText(label).width + 12;
  roundedRect(ctx, p.x - nw / 2, p.y - 34, nw, 15, 7);
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fill();
  ctx.fillStyle = isLocal ? "#fef08a" : "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, p.x, p.y - 26);

  // Held item badge attached below/beside player
  const badge = getItemBadge(p.heldKind, p.heldId);
  if (badge) {
    drawBadgeToken(ctx, p.x + 17, p.y + 11, badge.code, badge.color, 11, badge.kind === "raw");
    const tag = badge.kind === "raw" ? `Raw ${badge.label}` : badge.label;
    ctx.font = "700 9px system-ui, sans-serif";
    const tw = ctx.measureText(tag).width + 10;
    roundedRect(ctx, p.x - tw / 2, p.y + 24, tw, 14, 6);
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.fill();
    ctx.fillStyle = badge.color;
    ctx.fillText(tag, p.x, p.y + 31.5);
  }
}

function drawSurgeOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  surge: RenderSurge,
  pulse: number,
): void {
  // Pulsing crimson border
  ctx.save();
  ctx.strokeStyle = `rgba(244, 63, 94, ${(0.45 + pulse * 0.45).toFixed(2)})`;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);
  ctx.restore();

  const barW = 410;
  const barH = 30;
  const barX = (width - barW) / 2;
  const barY = height - 42;
  const ratio = Math.max(
    0,
    Math.min(1, surge.progressSeconds / Math.max(0.1, surge.requiredSeconds)),
  );

  roundedRect(ctx, barX, barY, barW, barH, 10);
  ctx.fillStyle = "rgba(136, 19, 55, 0.94)";
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.stroke();

  if (ratio > 0.01) {
    roundedRect(ctx, barX + 2, barY + 2, (barW - 4) * ratio, barH - 4, 8);
    ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
    ctx.fill();
  }

  const eastState = surge.eastHolding ? "EAST ✓" : "EAST …";
  const westState = surge.westHolding ? "WEST ✓" : "WEST …";
  ctx.fillStyle = ratio > 0.55 ? "#0f172a" : "#ffffff";
  ctx.font = "800 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `MANA SURGE (${surge.remainingSeconds.toFixed(1)}s) · ${eastState} | ${westState}`,
    width / 2,
    barY + barH / 2 + 0.5,
  );
}
