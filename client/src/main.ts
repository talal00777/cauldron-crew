import "./styles.css";
import {
  GAME_NAME,
  RECIPES,
  WORKSHOP_STATIONS,
  getRecipeById,
  type Wing,
} from "@cauldron-crew/shared";
import { copyToClipboard } from "./clipboard.js";
import { formatEndSummary } from "./endScreen.js";
import { formatStabilityHearts, formatTimer } from "./hud.js";
import { KeyboardController } from "./keyboard.js";
import { computeLobbyControls, type LobbyPlayerSummary } from "./lobbyView.js";
import { WorkshopNetworkClient } from "./network.js";
import { renderWorkshopCanvas, type RenderSceneState } from "./renderer.js";
import { buildInviteUrl, extractRoomCodeFromSearch } from "./roomLink.js";
import { loadSavedNickname, saveNickname } from "./storage.js";
import {
  didStabilizeSurge,
  getIngredientVisual,
  getOrderUrgency,
  getPotionVisual,
} from "./visuals.js";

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
  maxSeconds?: number;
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

const CAULDRON_SVG = `<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="37" r="21" fill="#1e3a5f" stroke="#f59e0b" stroke-width="4"/>
  <ellipse cx="32" cy="24" rx="16" ry="5" fill="#34d399"/>
  <circle cx="24" cy="14" r="4.5" fill="#4ade80"/>
  <circle cx="38" cy="11" r="3.5" fill="#fde047"/>
</svg>`;

const root = document.getElementById("app");
const net = new WorkshopNetworkClient();
const keyboard = new KeyboardController();

let playerName = loadSavedNickname("Alchemist");
let roomCodeInput = extractRoomCodeFromSearch(window.location.search) ?? "";
let statusMessage = "";
let copyFeedback = "";
let copyTimer: number | null = null;
let currentView: "landing" | "lobby" | "playing" | "end" = "landing";
let canvasEl: HTMLCanvasElement | null = null;
let hudEl: HTMLElement | null = null;
let ordersEl: HTMLElement | null = null;
let toastEl: HTMLElement | null = null;
let lastHudKey = "";
let lastSurgesStabilized: number | null = null;
let toastTimer: number | null = null;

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

function clampPct(ratio: number): number {
  return Math.round(Math.max(0, Math.min(100, ratio * 100)));
}

function resetPlayingTrackers(): void {
  lastHudKey = "";
  lastSurgesStabilized = null;
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function showSurgeToast(): void {
  if (!toastEl) return;
  toastEl.textContent = "+50 Gold & +1 Stability!";
  toastEl.classList.add("is-visible");
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl?.classList.remove("is-visible");
    toastTimer = null;
  }, 2000);
}

function buildRecipeBarHtml(): string {
  return RECIPES.map((recipe) => {
    const pot = getPotionVisual(recipe.id);
    const chips = recipe.ingredients
      .map((ingId) => {
        const ing = getIngredientVisual(ingId);
        return `<span class="ing-chip"><span class="swatch swatch--${ing.cssKey}"></span><span class="ing-code code--${ing.cssKey}">${escapeHtml(ing.code)}</span></span>`;
      })
      .join("");
    const surgeTag = recipe.triggersSurge ? `<span class="tag tag--surge">Surge</span>` : "";
    return `<span class="recipe-item"><span class="swatch swatch--${pot.cssKey}"></span><strong>${escapeHtml(recipe.name)}</strong> ${chips} ${surgeTag}</span>`;
  }).join("");
}

function renderLanding(): void {
  if (!root) return;
  resetPlayingTrackers();
  currentView = "landing";
  canvasEl = null;
  root.innerHTML = `
    <section class="card">
      <div class="hero">
        <div class="hero-emblem">${CAULDRON_SVG}</div>
        <h1>${escapeHtml(GAME_NAME)}</h1>
        <p>2–4 player cooperative alchemy workshop. Split across two wings, pass prepped ingredients across the counter, hit 500 gold in 3:00, and stabilize Mana Surges together.</p>
      </div>

      <div class="name-box">
        <label class="field-label" for="name-input">Alchemist Name</label>
        <input id="name-input" placeholder="Your name" maxlength="16" value="${escapeHtml(playerName)}" />
      </div>

      <div class="action-grid">
        <div class="subcard">
          <h3>Host a Workshop</h3>
          <p>Start a private lobby with a 6-character code. Invite friends or fill empty seats with bots.</p>
          <button id="create-btn" class="accent">Create Room</button>
        </div>
        <div class="subcard">
          <h3>Join a Crew</h3>
          <p>Paste a friend's 6-character room code or open their invite link directly.</p>
          <div class="row">
            <input id="code-input" class="code-input" placeholder="ABC123" maxlength="8" value="${escapeHtml(roomCodeInput)}" />
            <button id="join-btn">Join Room</button>
          </div>
        </div>
      </div>

      ${statusMessage ? `<p class="error-banner">${escapeHtml(statusMessage)}</p>` : ""}

      <div class="primer-grid">
        <div class="primer primer--east">
          <strong>East Wing · Gather &amp; Prep</strong>
          Grab raw herbs from crates, crush them at the Mortar, and set prepped items onto the 3-slot Pass-Through Counter.
        </div>
        <div class="primer primer--west">
          <strong>West Wing · Brew &amp; Deliver</strong>
          Pull prepped items into the Cauldron (any order), scoop ready potions with an empty Flask, and submit at Deliver.
        </div>
      </div>
      <p class="hint">
        Move with <kbd>WASD</kbd> / <kbd>↑↓←→</kbd> · Interact with <kbd>Space</kbd> / <kbd>E</kbd> · During a <strong>Mana Surge</strong>, both wings hold their Mana Valve at the same time.
      </p>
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

  const handleCreate = async () => {
    statusMessage = "";
    saveNickname(playerName);
    try {
      const room = await net.createRoom(playerName);
      bindRoom(room);
    } catch (err) {
      statusMessage = err instanceof Error ? err.message : "Could not create room.";
      renderLanding();
    }
  };

  const handleJoin = async () => {
    statusMessage = "";
    if (!roomCodeInput.trim()) {
      statusMessage = "Enter a room code first.";
      renderLanding();
      return;
    }
    saveNickname(playerName);
    try {
      const room = await net.joinByCode(roomCodeInput, playerName);
      bindRoom(room);
    } catch (err) {
      statusMessage = err instanceof Error ? err.message : "Could not join room.";
      renderLanding();
    }
  };

  document.getElementById("create-btn")?.addEventListener("click", () => void handleCreate());
  document.getElementById("join-btn")?.addEventListener("click", () => void handleJoin());
  nameEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") void (roomCodeInput.trim() ? handleJoin() : handleCreate());
  });
  codeEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") void handleJoin();
  });
}

function renderWingColumn(
  wing: Wing,
  title: string,
  subtitle: string,
  players: readonly LobbyPlayerSummary[],
  hostId: string,
  localId: string,
): string {
  const seated = players.filter((p) => p.wing === wing);
  const rows = seated.map((p) => {
    const tags: string[] = [];
    if (p.id === hostId) tags.push(`<span class="tag tag--host">Host</span>`);
    if (p.id === localId) tags.push(`<span class="tag tag--you">You</span>`);
    if (p.isBot) tags.push(`<span class="tag tag--bot">Bot</span>`);
    return `<li class="seat"><span>${escapeHtml(p.name)}</span><span class="row">${tags.join("")}</span></li>`;
  });
  while (rows.length < 2) {
    rows.push(`<li class="seat seat--empty">Open seat</li>`);
  }
  return `
    <div class="wing-col wing-col--${wing}">
      <div class="wing-title">
        <h3>${escapeHtml(title)}</h3>
        <span>${escapeHtml(subtitle)}</span>
      </div>
      <ul class="seat-list">${rows.join("")}</ul>
    </div>
  `;
}

function renderLobby(state: SyncedState): void {
  if (!root || !net.room) return;
  resetPlayingTrackers();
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
  const isReady = controls.startHint === "Ready to start!";
  const statusText =
    !isHost && isReady ? "Ready — waiting for the host to start…" : controls.startHint;

  root.innerHTML = `
    <section class="card">
      <div class="lobby-header">
        <div class="room-badge">
          <div>
            <div class="meta">Workshop Code · ${players.length} / 4 Seats</div>
            <code class="room-code">${escapeHtml(state.roomCode)}</code>
          </div>
        </div>
        <div class="row">
          <button id="copy-link-btn" class="secondary ${copyFeedback === "Copied!" ? "is-copied" : ""}">${escapeHtml(copyFeedback || "Copy Invite Link")}</button>
          <button id="leave-btn" class="secondary">Leave</button>
        </div>
      </div>

      <div class="wing-grid">
        ${renderWingColumn("east", "East Wing", "Gather & Prep", players, state.hostId, net.room.sessionId)}
        ${renderWingColumn("west", "West Wing", "Brew & Deliver", players, state.hostId, net.room.sessionId)}
      </div>

      <div class="row row--between">
        <div class="row">
          <button id="swap-wing-btn" class="secondary">Swap Wing (East/West)</button>
          ${isHost ? `<button id="add-bot-btn" class="secondary" ${controls.canAddBot ? "" : "disabled"}>+ Add Bot</button>` : ""}
          ${isHost ? `<button id="remove-bot-btn" class="secondary" ${controls.canRemoveBot ? "" : "disabled"}>- Remove Bot</button>` : ""}
        </div>
        ${isHost ? `<button id="start-btn" class="accent" ${controls.canStart ? "" : "disabled"}>Start Round</button>` : ""}
      </div>

      <p class="lobby-status ${isReady ? "lobby-status--ready" : ""}">${escapeHtml(statusText)}</p>
      ${statusMessage ? `<p class="error-banner">${escapeHtml(statusMessage)}</p>` : ""}
    </section>
  `;

  document.getElementById("copy-link-btn")?.addEventListener("click", async () => {
    const url = buildInviteUrl(window.location.origin, window.location.pathname, state.roomCode);
    const ok = await copyToClipboard(url);
    copyFeedback = ok ? "Copied!" : url;
    if (copyTimer !== null) window.clearTimeout(copyTimer);
    if (ok) {
      copyTimer = window.setTimeout(() => {
        copyFeedback = "";
        copyTimer = null;
        const latest = getState();
        if (latest && currentView === "lobby") renderLobby(latest);
      }, 2000);
    }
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

function mountPlayingView(roomCode: string): void {
  if (!root) return;
  resetPlayingTrackers();
  currentView = "playing";
  root.innerHTML = `
    <div class="hud">
      <div id="hud-bar" class="hud-stats"></div>
      <div class="hud-actions">
        <span class="hud-code">${escapeHtml(roomCode)}</span>
        <button id="hud-leave-btn" class="secondary compact">Leave</button>
      </div>
    </div>
    <div id="orders-bar" class="orders"></div>
    <div class="stage">
      <canvas id="workshop-canvas" width="800" height="500"></canvas>
      <div id="surge-toast" class="toast" role="status" aria-live="polite"></div>
    </div>
    <div class="recipe-bar" aria-label="Potion recipes">${buildRecipeBarHtml()}</div>
    <p class="hint">
      <kbd>WASD</kbd> / <kbd>↑↓←→</kbd> Move · <kbd>Space</kbd> / <kbd>E</kbd> Interact (hold on Valve during Surge) · Dashed badge = Raw · Solid badge = Prepped · Room <strong>${escapeHtml(roomCode)}</strong>
    </p>
  `;
  hudEl = document.getElementById("hud-bar");
  ordersEl = document.getElementById("orders-bar");
  canvasEl = document.getElementById("workshop-canvas") as HTMLCanvasElement | null;
  toastEl = document.getElementById("surge-toast");
  document.getElementById("hud-leave-btn")?.addEventListener("click", async () => {
    await net.leave();
    renderLanding();
  });
}

function updatePlayingHud(state: SyncedState): void {
  if (didStabilizeSurge(lastSurgesStabilized, state.surgesStabilized)) {
    showSurgeToast();
  }
  lastSurgesStabilized = state.surgesStabilized;

  const orders = [...state.orders];
  const sec = Math.max(0, Math.ceil(state.remainingSeconds));
  const key = [
    state.gold,
    state.targetGold,
    sec,
    state.stability,
    state.maxStability,
    state.streak,
    ...orders.map((o) => `${o.id}:${o.recipeId}:${Math.ceil(o.remainingSeconds)}:${o.gold}`),
  ].join("|");
  if (key === lastHudKey) return;
  lastHudKey = key;

  const goldPct = clampPct(state.gold / Math.max(1, state.targetGold));
  const timeClass = sec <= 15 ? "hud-value--urgent" : sec <= 45 ? "hud-value--warn" : "";
  const hearts = formatStabilityHearts(state.stability, state.maxStability);

  if (hudEl) {
    hudEl.innerHTML = `
      <div class="hud-stat">
        <span class="hud-label">Gold Quota</span>
        <span class="hud-value">${Number(state.gold)} / ${Number(state.targetGold)}</span>
        <div class="meter"><div class="meter-fill" style="width:${goldPct}%"></div></div>
      </div>
      <div class="hud-stat">
        <span class="hud-label">Time Left</span>
        <span class="hud-value ${timeClass}">${escapeHtml(formatTimer(state.remainingSeconds))}</span>
      </div>
      <div class="hud-stat">
        <span class="hud-label">Stability</span>
        <span class="hud-value hud-value--hearts">${escapeHtml(hearts)}</span>
      </div>
      <div class="hud-stat">
        <span class="hud-label">Streak</span>
        <span class="hud-value">x${Number(state.streak)}</span>
      </div>
    `;
  }

  if (ordersEl) {
    ordersEl.innerHTML = orders
      .map((o) => {
        const recipe = getRecipeById(o.recipeId);
        const pot = getPotionVisual(o.recipeId);
        const name = recipe?.name ?? pot.label;
        const { ratio, level } = getOrderUrgency(o.remainingSeconds, o.maxSeconds ?? 55);
        const pct = clampPct(ratio);
        const ings = (recipe?.ingredients ?? [])
          .map((ingId) => {
            const ing = getIngredientVisual(ingId);
            return `<span class="ing-chip"><span class="ing-code code--${ing.cssKey}">${escapeHtml(ing.code)}</span>${escapeHtml(ing.label)}</span>`;
          })
          .join("");
        const surgeTag = recipe?.triggersSurge ? `<span class="tag tag--surge">Surge</span>` : "";
        return `
          <div class="order-card order-card--${level}">
            <div class="order-top">
              <span class="order-name"><span class="swatch swatch--${pot.cssKey}"></span>${escapeHtml(name)} ${surgeTag}</span>
              <span class="order-meta">${Math.max(0, Math.ceil(o.remainingSeconds))}s · ${Number(o.gold)}g</span>
            </div>
            <div class="order-ings">${ings}</div>
            <div class="order-bar order-bar--${level}" style="width:${pct}%"></div>
          </div>
        `;
      })
      .join("");
  }
}

function renderEndScreen(state: SyncedState): void {
  if (!root) return;
  resetPlayingTrackers();
  currentView = "end";
  canvasEl = null;
  const phase = state.phase === "victory" ? "victory" : "defeat";
  const summary = formatEndSummary({
    phase,
    gold: state.gold,
    targetGold: state.targetGold,
    potionsDelivered: state.potionsDelivered,
    surgesStabilized: state.surgesStabilized,
  });

  root.innerHTML = `
    <section class="card end-card end-card--${phase}">
      <div class="hero-emblem">${CAULDRON_SVG}</div>
      <h2>${escapeHtml(summary.headline)}</h2>
      <p class="hint" style="margin-top:0;">${escapeHtml(summary.subtitle)}</p>
      <div class="stats-grid">
        ${summary.stats.map((s) => `<div class="stat-tile">${escapeHtml(s)}</div>`).join("")}
      </div>
      <div class="row" style="margin-top:6px;">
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
  if (!state || !state.phase) return;

  if (state.phase === "lobby") {
    renderLobby(state);
  } else if (state.phase === "playing") {
    if (currentView !== "playing") mountPlayingView(state.roomCode);
    updatePlayingHud(state);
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
    resetPlayingTrackers();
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
