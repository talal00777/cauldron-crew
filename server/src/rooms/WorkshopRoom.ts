import { Room, type Client } from "colyseus";
import { MAX_PLAYERS, generateRoomCode, pickBalancedWing, type Wing } from "@cauldron-crew/shared";
import { WorkshopSimulation } from "../WorkshopSimulation.js";
import { AlchemistBotManager } from "../bots/AlchemistBot.js";
import { parseRawInput, sanitizePlayerName } from "../inputGuard.js";
import { canStartRound } from "../lobbyRules.js";
import {
  CounterSlotSchema,
  OrderSchema,
  PlayerSchema,
  WorkshopState,
} from "../schema/WorkshopState.js";

export type WorkshopStateInstance = InstanceType<typeof WorkshopState>;

export interface JoinRoomOptions {
  name?: string;
  roomCode?: string;
}

export class WorkshopRoom extends Room<{ state: WorkshopStateInstance }> {
  private readonly sim = new WorkshopSimulation();
  private readonly botManager = new AlchemistBotManager();

  override onCreate(): void {
    this.roomId = generateRoomCode();
    this.maxClients = MAX_PLAYERS;
    this.patchRate = 50;
    this.maxMessagesPerSecond = 60;

    const state = new WorkshopState();
    state.roomCode = this.roomId;
    for (const slot of this.sim.counters) {
      state.counters.push(new CounterSlotSchema({ stationId: slot.stationId }));
    }
    this.state = state;

    this.onMessage("input", (client, raw) => {
      this.sim.applyPlayerInput(client.sessionId, parseRawInput(raw));
    });

    this.onMessage("toggle_wing", (client) => {
      this.sim.toggleWing(client.sessionId);
      this.syncState();
    });

    this.onMessage("add_bot", (client) => {
      if (this.sim.phase !== "lobby" || client.sessionId !== this.state.hostId) return;
      if (this.sim.players.size >= MAX_PLAYERS) return;
      const wings = [...this.sim.players.values()].map((p) => p.wing);
      const bot = this.botManager.createBotSeat(wings);
      this.sim.addPlayer(bot.id, bot.name, bot.wing, true);
      this.syncState();
    });

    this.onMessage("remove_bot", (client) => {
      if (this.sim.phase !== "lobby" || client.sessionId !== this.state.hostId) return;
      const bots = [...this.sim.players.values()].filter((p) => p.isBot);
      const lastBot = bots[bots.length - 1];
      if (lastBot) {
        this.sim.removePlayer(lastBot.id);
        this.syncState();
      }
    });

    this.onMessage("start_round", (client) => {
      if (this.sim.phase !== "lobby" || client.sessionId !== this.state.hostId) return;
      const seats = [...this.sim.players.values()].map((p) => ({
        id: p.id,
        wing: p.wing,
        isBot: p.isBot,
      }));
      const check = canStartRound(seats);
      if (!check.ok) {
        client.send("error", { message: check.reason ?? "Cannot start round." });
        return;
      }
      this.sim.startRound();
      this.syncState();
    });

    this.onMessage("play_again", () => {
      if (this.sim.phase !== "victory" && this.sim.phase !== "defeat") return;
      this.sim.resetToLobby();
      this.syncState();
    });

    this.setTimestep((deltaMs) => {
      this.tick(Math.min(0.1, deltaMs / 1000));
    }, 50);
  }

  override onJoin(client: Client, options?: JoinRoomOptions): void {
    const existing = this.sim.players.get(client.sessionId);
    if (existing) return;

    // Make room if bots occupy slots when a human joins the lobby
    if (this.sim.phase === "lobby" && this.sim.players.size >= MAX_PLAYERS) {
      const bot = [...this.sim.players.values()].find((p) => p.isBot);
      if (bot) this.sim.removePlayer(bot.id);
    }

    const wings: Wing[] = [...this.sim.players.values()].map((p) => p.wing);
    const wing = pickBalancedWing(wings);
    const name = sanitizePlayerName(options?.name);
    this.sim.addPlayer(client.sessionId, name, wing, false);

    if (!this.state.hostId) {
      this.state.hostId = client.sessionId;
    }
    this.syncState();
  }

  override async onDrop(client: Client): Promise<void> {
    try {
      await this.allowReconnection(client, 30);
    } catch {
      // Timed out; onLeave handles seat cleanup
    }
  }

  override onLeave(client: Client): void {
    this.sim.removePlayer(client.sessionId);
    if (this.state.hostId === client.sessionId) {
      const nextHuman = [...this.sim.players.values()].find((p) => !p.isBot);
      this.state.hostId = nextHuman?.id ?? "";
    }
    this.syncState();
  }

  private tick(dtSeconds: number): void {
    if (this.sim.phase !== "playing") return;

    // Bots compute standard PlayerInput from public state snapshot and submit via applyPlayerInput
    const snapshot = this.sim.toBotSnapshot();
    for (const p of this.sim.players.values()) {
      if (!p.isBot) continue;
      const botInput = this.botManager.computeInput(snapshot, p.id);
      this.sim.applyPlayerInput(p.id, botInput);
    }

    this.sim.step(dtSeconds);
    this.syncState();
  }

  private syncState(): void {
    const s = this.state;
    s.phase = this.sim.phase;
    s.gold = this.sim.gold;
    s.targetGold = this.sim.targetGold;
    s.stability = this.sim.stability;
    s.maxStability = this.sim.maxStability;
    s.streak = this.sim.streak;
    s.remainingSeconds = this.sim.remainingSeconds;
    s.potionsDelivered = this.sim.potionsDelivered;
    s.surgesStabilized = this.sim.surgesStabilized;

    // Sync players
    for (const key of [...s.players.keys()]) {
      if (!this.sim.players.has(key)) s.players.delete(key);
    }
    for (const [id, p] of this.sim.players) {
      let sp = s.players.get(id);
      if (!sp) {
        sp = new PlayerSchema({ id, name: p.name, wing: p.wing, isBot: p.isBot });
        s.players.set(id, sp);
      }
      sp.name = p.name;
      sp.wing = p.wing;
      sp.isBot = p.isBot;
      sp.x = p.x;
      sp.y = p.y;
      sp.heldKind = p.heldItem?.kind ?? "";
      sp.heldId = p.heldItem?.id ?? "";
    }

    // Sync counters in-place
    for (let i = 0; i < this.sim.counters.length; i++) {
      const src = this.sim.counters[i];
      const dst = s.counters[i];
      if (src && dst) {
        dst.stationId = src.stationId;
        dst.itemKind = src.item?.kind ?? "";
        dst.itemId = src.item?.id ?? "";
      }
    }

    // Sync cauldron
    s.cauldron.status = this.sim.cauldron.status;
    s.cauldron.brewRemainingSeconds = this.sim.cauldron.brewRemainingSeconds;
    s.cauldron.recipeId = this.sim.cauldron.recipeId ?? "";
    const curIng = [...s.cauldron.ingredients].join("|");
    const nextIng = this.sim.cauldron.ingredients.join("|");
    if (curIng !== nextIng) {
      s.cauldron.ingredients.splice(
        0,
        s.cauldron.ingredients.length,
        ...this.sim.cauldron.ingredients,
      );
    }

    // Sync orders
    while (s.orders.length > this.sim.orders.length) s.orders.pop();
    for (let i = 0; i < this.sim.orders.length; i++) {
      const src = this.sim.orders[i];
      if (!src) continue;
      let dst = s.orders[i];
      if (!dst) {
        dst = new OrderSchema();
        s.orders.push(dst);
      }
      dst.id = src.id;
      dst.recipeId = src.recipeId;
      dst.remainingSeconds = src.remainingSeconds;
      dst.maxSeconds = src.maxSeconds;
      dst.gold = src.gold;
    }

    // Sync Mana Surge
    s.surge.active = this.sim.surge.active;
    s.surge.remainingSeconds = this.sim.surge.remainingSeconds;
    s.surge.progressSeconds = this.sim.surge.progressSeconds;
    s.surge.requiredSeconds = this.sim.surge.requiredSeconds;
    s.surge.eastHolding = this.sim.surge.eastHolding;
    s.surge.westHolding = this.sim.surge.westHolding;
  }
}
