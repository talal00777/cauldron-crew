import "./styles.css";
import { GAME_NAME, WORKSHOP_STATIONS, type Wing } from "@cauldron-crew/shared";
import { copyToClipboard } from "./clipboard.js";
import { formatEndSummary } from "./endScreen.js";
import { presentHud } from "./gameView.js";
import { KeyboardController } from "./keyboard.js";
import { computeLobbyControls, type LobbyPlayerSummary } from "./lobbyView.js";
import { WorkshopNetworkClient } from "./network.js";
import { renderWorkshopCanvas, type RenderSceneState } from "./renderer.js";
import { buildInviteUrl, extractRoomCodeFromSearch } from "./roomLink.js";

interface SyncedPlayer {
  id: string;
  name: string;
  wing: Wing;
  isBot: boolean;
  x: number;
  y: number;
  heldKind: string;
  heldId: string;
}

interface SyncedCounter {
  stationId: string;
  itemKind: string;
  itemId: string;
}

interface SyncedOrder {
  id: string;
  recipeId: string;
  remainingSeconds: number;
  gold: number;
}

interface SyncedState {
  roomCode: string;
  phase: "lobby" | "playing" | "victory" | "defeat";
  hostId: string;
  gold: number;
  targetGold: number;
  stability: number;
  maxStability: number;
  streak: number;
  remainingSeconds: number;
  potionsDelivered: number;
  surgesStabilized: number;
  players: { values(): Iterable<SyncedPlayer> };
  counters: Iterable<SyncedCounter>;
  cauldron: {
    status: string;
    ingredients: Iterable<string>;
    brewRemainingSeconds: number;
    recipeId: string;
  };
  orders: Iterable<SyncedOrder>;
  surge: {
    active: boolean;
    remainingSeconds: number;
    progressSeconds: number;
    requiredSeconds: number;
    eastHolding: boolean;
    westHolding: boolean;
  };
}

const root = document.getElementById("app");
const net = new WorkshopNetworkClient();
const keyboard = new KeyboardController();

let playerName = "Alchemist";
let roomCodeInput = extractRoomCodeFromSearch(window.location.search) ?? "";
let statusMessage = "";
let copyFeedback = "";
let currentView: "landing" | "lobby" | "playing" | "end" = "landing";
let canvasEl: HTMLCanvasElement | null = null;
let hudEl: HTMLElement | null = null;
let ordersEl: HTMLElement | null = null;

window.addEventListener("keydown", (e) => {
  if (currentView !== "playing") return;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
    e.preventDefault();
  }
  keyboard.handleKeyDown(e.key);
});
window.addEventListener("keyup", (e) => keyboard.handleKeyUp(e.key));
window.addEventListener("blur", () => keyboard.reset());

function getState(): SyncedState | null {
  return (net.room?.state as SyncedState | undefined) ?? null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderLanding(): void {
  if (!root) return;
  currentView = "landing";
  canvasEl = null;
  root.innerHTML = `
    <section class="card">
      <h1>${GAME_NAME}</h1>
      <p class="hint">2–4 player cooperative alchemy workshop. East preps &amp; passes across the counter; West brews, bottles &amp; delivers. Hold both Mana Valves during Surges!</p>
      <div class="row" style="margin-bottom:12px;">
        <input id="name-input" placeholder="Your name" maxlength="16" value="${escapeHtml(playerName)}" />
        <button id="create-btn" class="accent">Create Room</button>
      </div>
      <div class="row">
        <input id="code-input" placeholder="Room code (e.g. ABC123)" maxlength="8" value="${escapeHtml(roomCodeInput)}" />
        <button id="join-btn">Join Room</button>
      </div>
      ${statusMessage ? `<p style="color:#f87171;margin-top:10px;">${escapeHtml(statusMessage)}</p>` : ""}
    </section>
  `;

  const nameEl = document.getElementById("name-input") as HTMLInputElement | null;
  const codeEl = document.getElementById("code-input") as HTMLInputElement | null;
  nameEl?.addEventListener("input", () => {
    playerName = nameEl.value;
  });
  codeEl?.addEventListener("input", () => {
    roomCodeInput = codeEl.value.toUpperCase();
  });

  document.getElementById("create-btn")?.addEventListener("click", async () => {
    statusMessage = "";
    try {
      const room = await net.createRoom(playerName);
      bindRoom(room);
    } catch (err) {
      statusMessage = err instanceof Error ? err.message : "Could not create room.";
      renderLanding();
    }
  });

  document.getElementById("join-btn")?.addEventListener("click", async () => {
    statusMessage = "";
    if (!roomCodeInput.trim()) {
      statusMessage = "Enter a room code first.";
      renderLanding();
      return;
    }
    try {
      const room = await net.joinByCode(roomCodeInput, playerName);
      bindRoom(room);
    } catch (err) {
      statusMessage = err instanceof Error ? err.message : "Could not join room.";
      renderLanding();
    }
  });
}

function renderLobby(state: SyncedState): void {
  if (!root || !net.room) return;
  currentView = "lobby";
  canvasEl = null;

  const players: LobbyPlayerSummary[] = [...state.players.values()].map((p) => ({
    id: p.id,
    name: p.name,
    wing: p.wing,
    isBot: p.isBot,
  }));
  const isHost = state.hostId === net.room.sessionId;
  const controls = computeLobbyControls(players, isHost);

  const seatRows = players
    .map(
      (p) =>
        `<li><strong>${escapeHtml(p.name)}</strong> ${p.isBot ? "(Bot)" : ""} — <em>${p.wing.toUpperCase()} Wing</em></li>`,
    )
    .join("");

  root.innerHTML = `
    <section class="card">
      <div class="row" style="justify-content:space-between;">
        <h2>Room Code: <code>${escapeHtml(state.roomCode)}</code></h2>
        <div class="row">
          <button id="copy-link-btn" class="secondary">${copyFeedback || "Copy Invite Link"}</button>
          <button id="leave-btn" class="secondary">Leave</button>
        </div>
      </div>
      <ul>${seatRows}</ul>
      <div class="row" style="margin-top:12px;">
        <button id="swap-wing-btn" class="secondary">Swap Wing (East/West)</button>
        ${isHost ? `<button id="add-bot-btn" ${controls.canAddBot ? "" : "disabled"}>+ Add Bot</button>` : ""}
        ${isHost ? `<button id="remove-bot-btn" class="secondary" ${controls.canRemoveBot ? "" : "disabled"}>- Remove Bot</button>` : ""}
        ${isHost ? `<button id="start-btn" class="accent" ${controls.canStart ? "" : "disabled"}>Start Round</button>` : ""}
      </div>
      <p class="hint">${escapeHtml(controls.startHint)}</p>
      ${statusMessage ? `<p style="color:#f87171;">${escapeHtml(statusMessage)}</p>` : ""}
    </section>
  `;

  document.getElementById("copy-link-btn")?.addEventListener("click", async () => {
    const url = buildInviteUrl(window.location.origin, window.location.pathname, state.roomCode);
    const ok = await copyToClipboard(url);
    copyFeedback = ok ? "Copied!" : url;
    renderLobby(state);
  });
  document
    .getElementById("swap-wing-btn")
    ?.addEventListener("click", () => net.sendAction("toggle_wing"));
  document
    .getElementById("add-bot-btn")
    ?.addEventListener("click", () => net.sendAction("add_bot"));
  document
    .getElementById("remove-bot-btn")
    ?.addEventListener("click", () => net.sendAction("remove_bot"));
  document
    .getElementById("start-btn")
    ?.addEventListener("click", () => net.sendAction("start_round"));
  document.getElementById("leave-btn")?.addEventListener("click", async () => {
    await net.leave();
    renderLanding();
  });
}

function mountPlayingView(): void {
  if (!root) return;
  currentView = "playing";
  root.innerHTML = `
    <div id="hud-bar" class="hud"></div>
    <div id="orders-bar" class="orders"></div>
    <canvas id="workshop-canvas" width="800" height="500"></canvas>
    <p class="hint">
      <strong>Controls:</strong> WASD / Arrows to move · Space / E to interact |
      <strong>Recipes:</strong> Healing (Moonleaf + Dew) · Flame (Emberroot + Moonleaf) · Frost (Dew + Star Dust) · Phoenix [Surge!] (Moonleaf + Emberroot + Star Dust)
    </p>
  `;
  hudEl = document.getElementById("hud-bar");
  ordersEl = document.getElementById("orders-bar");
  canvasEl = document.getElementById("workshop-canvas") as HTMLCanvasElement | null;
}

function renderEndScreen(state: SyncedState): void {
  if (!root) return;
  currentView = "end";
  canvasEl = null;
  const summary = formatEndSummary({
    phase: state.phase === "victory" ? "victory" : "defeat",
    gold: state.gold,
    targetGold: state.targetGold,
    potionsDelivered: state.potionsDelivered,
    surgesStabilized: state.surgesStabilized,
  });

  root.innerHTML = `
    <section class="card">
      <h2>${escapeHtml(summary.headline)}</h2>
      <p class="hint">${escapeHtml(summary.subtitle)}</p>
      <ul>${summary.stats.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      <div class="row" style="margin-top:12px;">
        <button id="play-again-btn" class="accent">Play Again</button>
        <button id="leave-end-btn" class="secondary">Leave Room</button>
      </div>
    </section>
  `;
  document
    .getElementById("play-again-btn")
    ?.addEventListener("click", () => net.sendAction("play_again"));
  document.getElementById("leave-end-btn")?.addEventListener("click", async () => {
    await net.leave();
    renderLanding();
  });
}

function syncView(): void {
  const state = getState();
  if (!state) return;

  if (state.phase === "lobby") {
    renderLobby(state);
  } else if (state.phase === "playing") {
    if (currentView !== "playing") mountPlayingView();
    const hud = presentHud({
      gold: state.gold,
      targetGold: state.targetGold,
      stability: state.stability,
      maxStability: state.maxStability,
      streak: state.streak,
      remainingSeconds: state.remainingSeconds,
      orders: [...state.orders],
    });
    if (hudEl) {
      hudEl.textContent = `${hud.goldText}   |   ${hud.timerText}   |   ${hud.stabilityText}   |   ${hud.streakText}`;
    }
    if (ordersEl) {
      ordersEl.innerHTML = hud.orderLines
        .map((line) => `<span class="order-pill">${escapeHtml(line)}</span>`)
        .join("");
    }
  } else {
    renderEndScreen(state);
  }
}

function bindRoom(room: NonNullable<WorkshopNetworkClient["room"]>): void {
  statusMessage = "";
  copyFeedback = "";
  room.onStateChange(() => syncView());
  room.onMessage("error", (payload: { message?: string }) => {
    statusMessage = payload?.message ?? "Action rejected.";
    syncView();
  });
  room.onLeave(() => {
    keyboard.reset();
    renderLanding();
  });
  syncView();
}

// 20Hz client input pump
window.setInterval(() => {
  if (currentView !== "playing" || !net.room) return;
  const input = keyboard.getInput();
  net.sendInput(input.moveX, input.moveY, input.interact);
}, 50);

// Animation loop for crisp Canvas rendering
function drawLoop(): void {
  const state = getState();
  if (currentView === "playing" && state && canvasEl) {
    const ctx = canvasEl.getContext("2d");
    if (ctx) {
      const scene: RenderSceneState = {
        stations: WORKSHOP_STATIONS,
        players: [...state.players.values()],
        counters: [...state.counters],
        cauldron: {
          status: state.cauldron.status,
          ingredients: [...state.cauldron.ingredients],
          brewRemainingSeconds: state.cauldron.brewRemainingSeconds,
          recipeId: state.cauldron.recipeId,
        },
        surge: state.surge,
        localPlayerId: net.room?.sessionId ?? null,
      };
      renderWorkshopCanvas(ctx, scene);
    }
  }
  window.requestAnimationFrame(drawLoop);
}
window.requestAnimationFrame(drawLoop);

void net.tryReconnect().then((room) => {
  if (room) bindRoom(room);
  else renderLanding();
});
