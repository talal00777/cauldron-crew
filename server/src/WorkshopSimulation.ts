import {
  PLAYER_SPEED,
  WORKSHOP_STATIONS,
  applyOrderSuccess,
  applyOverboilPenalty,
  applyStationInteraction,
  applySurgeBonus,
  clampPlayerPosition,
  createIdleSurge,
  createInitialCauldron,
  createInitialCounters,
  createOrderTicket,
  evaluateRoundOutcome,
  findNearestStation,
  fulfillMatchingOrder,
  getRecipeById,
  sanitizePlayerInput,
  tickCauldron,
  tickManaSurge,
  tickOrders,
  triggerManaSurge,
  type BotWorldSnapshot,
  type CauldronState,
  type CounterSlotState,
  type HeldItem,
  type ManaSurgeState,
  type OrderTicket,
  type PlayerInput,
  type RoundOutcome,
  type Wing,
} from "@cauldron-crew/shared";

export interface SimPlayer {
  id: string;
  name: string;
  wing: Wing;
  isBot: boolean;
  x: number;
  y: number;
  heldItem: HeldItem | null;
  input: PlayerInput;
  prevInteract: boolean;
}

export class WorkshopSimulation {
  public phase: "lobby" | RoundOutcome = "lobby";
  public gold = 0;
  public targetGold = 500;
  public stability = 5;
  public maxStability = 5;
  public streak = 0;
  public remainingSeconds = 180;
  public potionsDelivered = 0;
  public surgesStabilized = 0;
  public players = new Map<string, SimPlayer>();
  public counters: CounterSlotState[] = createInitialCounters();
  public cauldron: CauldronState = createInitialCauldron();
  public orders: OrderTicket[] = [];
  public surge: ManaSurgeState = createIdleSurge(2);

  private orderCounter = 0;
  private spawnCooldown = 0;
  private lastRecipeId = "";

  addPlayer(id: string, name: string, wing: Wing, isBot: boolean): SimPlayer {
    const slot = this.players.size;
    const x = wing === "east" ? 180 + (slot % 2) * 80 : 520 + (slot % 2) * 80;
    const y = 160 + Math.floor(slot / 2) * 140;
    const clamped = clampPlayerPosition(x, y, wing);
    const p: SimPlayer = {
      id,
      name,
      wing,
      isBot,
      x: clamped.x,
      y: clamped.y,
      heldItem: null,
      input: { moveX: 0, moveY: 0, interact: false },
      prevInteract: false,
    };
    this.players.set(id, p);
    return p;
  }

  removePlayer(id: string): void {
    this.players.delete(id);
  }

  toggleWing(id: string): void {
    if (this.phase !== "lobby") return;
    const p = this.players.get(id);
    if (!p) return;
    p.wing = p.wing === "east" ? "west" : "east";
    const pos = clampPlayerPosition(p.wing === "east" ? 200 : 560, p.y, p.wing);
    p.x = pos.x;
    p.y = pos.y;
  }

  startRound(): void {
    this.phase = "playing";
    this.gold = 0;
    this.stability = this.maxStability;
    this.streak = 0;
    this.remainingSeconds = 180;
    this.potionsDelivered = 0;
    this.surgesStabilized = 0;
    this.counters = createInitialCounters();
    this.cauldron = createInitialCauldron();
    this.orders = [];
    this.surge = createIdleSurge(2);
    this.orderCounter = 0;
    this.spawnCooldown = 14;
    this.lastRecipeId = "";

    let idx = 0;
    for (const p of this.players.values()) {
      const pos = clampPlayerPosition(
        p.wing === "east" ? 180 + (idx % 2) * 80 : 520 + (idx % 2) * 80,
        170 + Math.floor(idx / 2) * 120,
        p.wing,
      );
      p.x = pos.x;
      p.y = pos.y;
      p.heldItem = null;
      p.input = { moveX: 0, moveY: 0, interact: false };
      p.prevInteract = false;
      idx += 1;
    }

    this.spawnOrder();
    this.spawnOrder();
  }

  resetToLobby(): void {
    this.phase = "lobby";
    this.surge = createIdleSurge(2);
    this.orders = [];
    this.counters = createInitialCounters();
    this.cauldron = createInitialCauldron();
    for (const p of this.players.values()) {
      p.heldItem = null;
      p.input = { moveX: 0, moveY: 0, interact: false };
      p.prevInteract = false;
    }
  }

  applyPlayerInput(playerId: string, rawInput: Partial<PlayerInput>): void {
    const player = this.players.get(playerId);
    if (!player) return;
    player.input = sanitizePlayerInput(rawInput);
  }

  toBotSnapshot(): BotWorldSnapshot {
    return {
      activeSurge: this.surge,
      stations: WORKSHOP_STATIONS,
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        wing: p.wing,
        x: p.x,
        y: p.y,
        heldItem: p.heldItem,
      })),
      orders: this.orders.map((o) => ({ recipeId: o.recipeId })),
      counterSlots: this.counters,
      cauldrons: [
        {
          stationId: this.cauldron.stationId,
          ingredients: this.cauldron.ingredients,
          status: this.cauldron.status,
        },
      ],
    };
  }

  step(dtSeconds: number): void {
    if (this.phase !== "playing") return;

    this.remainingSeconds = Math.max(0, this.remainingSeconds - dtSeconds);
    let eastHolding = false;
    let westHolding = false;

    for (const p of this.players.values()) {
      const nextPos = clampPlayerPosition(
        p.x + p.input.moveX * PLAYER_SPEED * dtSeconds,
        p.y + p.input.moveY * PLAYER_SPEED * dtSeconds,
        p.wing,
      );
      p.x = nextPos.x;
      p.y = nextPos.y;

      const near = findNearestStation(p.x, p.y, p.wing);
      if (p.input.interact && near?.kind === "mana_valve" && this.surge.active) {
        if (p.wing === "east") eastHolding = true;
        else westHolding = true;
      } else if (p.input.interact && !p.prevInteract && near) {
        const res = applyStationInteraction({
          station: near,
          heldItem: p.heldItem,
          counterSlots: this.counters,
          cauldron: this.cauldron,
        });
        p.heldItem = res.heldItem;
        this.counters = res.counterSlots;
        this.cauldron = res.cauldron;

        if (res.triggerSurge && !this.surge.active) {
          this.surge = triggerManaSurge(12, 2);
        }

        if (res.deliveredRecipeId) {
          this.handleDelivery(res.deliveredRecipeId);
        }
      }
      p.prevInteract = p.input.interact;
    }

    this.cauldron = tickCauldron(this.cauldron, dtSeconds);

    const surgeStep = tickManaSurge(this.surge, dtSeconds, eastHolding, westHolding);
    this.surge = surgeStep.state;
    if (surgeStep.outcome === "stabilized") {
      const next = applySurgeBonus({
        gold: this.gold,
        stability: this.stability,
        maxStability: this.maxStability,
        streak: this.streak,
      });
      this.gold = next.gold;
      this.stability = next.stability;
      this.surgesStabilized += 1;
    } else if (surgeStep.outcome === "exploded") {
      this.applyPenalty();
      this.cauldron = createInitialCauldron();
    }

    const orderTick = tickOrders(this.orders, dtSeconds);
    this.orders = orderTick.activeOrders;
    for (let i = 0; i < orderTick.expiredCount; i++) {
      this.applyPenalty();
    }

    this.spawnCooldown -= dtSeconds;
    if (this.orders.length === 0 || (this.spawnCooldown <= 0 && this.orders.length < 3)) {
      this.spawnOrder();
      this.spawnCooldown = 16;
    }

    this.phase = evaluateRoundOutcome({
      gold: this.gold,
      targetGold: this.targetGold,
      stability: this.stability,
      remainingSeconds: this.remainingSeconds,
    });
  }

  private handleDelivery(recipeId: string): void {
    const fulfilled = fulfillMatchingOrder(this.orders, recipeId);
    this.orders = fulfilled.remainingOrders;
    if (fulfilled.matched) {
      const next = applyOrderSuccess(
        {
          gold: this.gold,
          stability: this.stability,
          maxStability: this.maxStability,
          streak: this.streak,
        },
        fulfilled.matched.gold,
      );
      this.gold = next.gold;
      this.streak = next.streak;
      this.potionsDelivered += 1;
      if (this.potionsDelivered % 2 === 0 && !this.surge.active) {
        this.surge = triggerManaSurge(12, 2);
      }
    }
  }

  private applyPenalty(): void {
    const next = applyOverboilPenalty({
      gold: this.gold,
      stability: this.stability,
      maxStability: this.maxStability,
      streak: this.streak,
    });
    this.stability = next.stability;
    this.streak = next.streak;
  }

  private spawnOrder(): void {
    const ids =
      this.orderCounter >= 2
        ? ["healing_draught", "flame_tonic", "frost_elixir", "phoenix_elixir"]
        : ["healing_draught", "flame_tonic", "frost_elixir"];
    const pool = ids.filter((id) => id !== this.lastRecipeId);
    const chosenId = pool[this.orderCounter % pool.length] ?? "healing_draught";
    const recipe = getRecipeById(chosenId);
    this.orderCounter += 1;
    this.lastRecipeId = chosenId;
    this.orders.push(
      createOrderTicket(`order_${this.orderCounter}`, chosenId, recipe?.gold ?? 100, 55),
    );
  }
}
