import { formatItemLabel } from "./hud.js";

export interface RenderStation {
  id: string;
  kind: string;
  x: number;
  y: number;
  label: string;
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

const STATION_COLORS: Record<string, string> = {
  crate: "#3c5a47",
  mortar: "#5e4b75",
  counter: "#8c6239",
  cauldron: "#2d4c7c",
  bottle_rack: "#3f6e78",
  delivery: "#9b6b1e",
  mana_valve: "#8f2d56",
  trash: "#474752",
};

export function renderWorkshopCanvas(ctx: CanvasRenderingContext2D, scene: RenderSceneState): void {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  // Floor halves: East Wing (left) & West Wing (right)
  ctx.fillStyle = "#1c222c";
  ctx.fillRect(0, 0, width / 2, height);
  ctx.fillStyle = "#221e2b";
  ctx.fillRect(width / 2, 0, width / 2, height);

  // Center Pass-Through Counter divider
  ctx.fillStyle = "#5c3d24";
  ctx.fillRect(width / 2 - 28, 0, 56, height);

  // Wing titles
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EAST WING — GATHER & PREP", width * 0.25, 22);
  ctx.fillText("WEST WING — BREW & DELIVER", width * 0.75, 22);

  // Stations
  for (const st of scene.stations) {
    const isValveSurge = st.kind === "mana_valve" && scene.surge.active;
    ctx.fillStyle = isValveSurge ? "#e11d48" : (STATION_COLORS[st.kind] ?? "#475569");
    ctx.fillRect(st.x - 32, st.y - 22, 64, 44);
    ctx.strokeStyle = isValveSurge ? "#fde047" : "#cbd5e1";
    ctx.lineWidth = isValveSurge ? 3 : 1.5;
    ctx.strokeRect(st.x - 32, st.y - 22, 64, 44);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(st.label, st.x, st.y + 4);

    if (st.kind === "counter") {
      const slot = scene.counters.find((c) => c.stationId === st.id);
      if (slot?.itemId) {
        ctx.fillStyle = "#fde68a";
        ctx.font = "10px system-ui, sans-serif";
        ctx.fillText(slot.itemId.replace(/_/g, " "), st.x, st.y + 18);
      }
    }

    if (st.kind === "cauldron") {
      const detail =
        scene.cauldron.status === "ready"
          ? "READY!"
          : scene.cauldron.status === "brewing"
            ? `${scene.cauldron.brewRemainingSeconds.toFixed(1)}s`
            : scene.cauldron.ingredients.join("+");
      if (detail) {
        ctx.fillStyle = scene.cauldron.status === "ready" ? "#4ade80" : "#bae6fd";
        ctx.font = "bold 10px system-ui, sans-serif";
        ctx.fillText(detail, st.x, st.y - 28);
      }
    }
  }

  // Players
  for (const p of scene.players) {
    const isLocal = p.id === scene.localPlayerId;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = p.wing === "east" ? "#34d399" : "#60a5fa";
    ctx.fill();
    ctx.lineWidth = isLocal ? 3 : 1.5;
    ctx.strokeStyle = isLocal ? "#fde047" : "#f8fafc";
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(p.isBot ? `[BOT] ${p.name}` : p.name, p.x, p.y - 24);

    if (p.heldId) {
      ctx.fillStyle = "#fef08a";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText(formatItemLabel(p.heldKind, p.heldId), p.x, p.y + 32);
    }
  }

  // Mana Surge alert bar (bottom center)
  if (scene.surge.active) {
    const barW = 320;
    const barX = (width - barW) / 2;
    const barY = height - 38;
    const ratio = Math.min(
      1,
      scene.surge.progressSeconds / Math.max(0.1, scene.surge.requiredSeconds),
    );
    ctx.fillStyle = "rgba(159, 18, 57, 0.9)";
    ctx.fillRect(barX, barY, barW, 26);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(barX, barY, barW * ratio, 26);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText(
      `MANA SURGE! Hold BOTH Valves (${scene.surge.remainingSeconds.toFixed(1)}s)`,
      width / 2,
      barY + 17,
    );
  }
}
