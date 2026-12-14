import { schema, t } from "@colyseus/schema";

export const PlayerSchema = schema(
  {
    id: t.string().default(""),
    name: t.string().default("Alchemist"),
    wing: t.string().default("east"),
    isBot: t.boolean().default(false),
    x: t.float32().default(180),
    y: t.float32().default(250),
    heldKind: t.string().default(""),
    heldId: t.string().default(""),
  },
  "PlayerSchema",
);

export const CounterSlotSchema = schema(
  {
    stationId: t.string().default(""),
    itemKind: t.string().default(""),
    itemId: t.string().default(""),
  },
  "CounterSlotSchema",
);

export const CauldronSchema = schema(
  {
    status: t.string().default("idle"),
    ingredients: t.array("string"),
    brewRemainingSeconds: t.float32().default(0),
    recipeId: t.string().default(""),
  },
  "CauldronSchema",
);

export const OrderSchema = schema(
  {
    id: t.string().default(""),
    recipeId: t.string().default(""),
    remainingSeconds: t.float32().default(55),
    maxSeconds: t.float32().default(55),
    gold: t.uint16().default(100),
  },
  "OrderSchema",
);

export const SurgeSchema = schema(
  {
    active: t.boolean().default(false),
    remainingSeconds: t.float32().default(0),
    progressSeconds: t.float32().default(0),
    requiredSeconds: t.float32().default(2),
    eastHolding: t.boolean().default(false),
    westHolding: t.boolean().default(false),
  },
  "SurgeSchema",
);

export const WorkshopState = schema(
  {
    roomCode: t.string().default(""),
    phase: t.string().default("lobby"),
    hostId: t.string().default(""),
    gold: t.uint32().default(0),
    targetGold: t.uint32().default(500),
    stability: t.uint8().default(5),
    maxStability: t.uint8().default(5),
    streak: t.uint16().default(0),
    remainingSeconds: t.float32().default(180),
    potionsDelivered: t.uint16().default(0),
    surgesStabilized: t.uint16().default(0),
    players: t.map(PlayerSchema),
    counters: t.array(CounterSlotSchema),
    cauldron: t.ref(CauldronSchema),
    orders: t.array(OrderSchema),
    surge: t.ref(SurgeSchema),
  },
  "WorkshopState",
);
