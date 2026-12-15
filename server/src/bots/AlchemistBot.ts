import {
  decideBotInput,
  type BotWorldSnapshot,
  type PlayerInput,
  type Wing,
} from "@cauldron-crew/shared";

const BOT_ROSTER = ["Merlin-Bot", "Lyra-Bot", "Pip-Bot", "Bramble-Bot"];

export interface BotSeatDescriptor {
  id: string;
  name: string;
  wing: Wing;
}

export class AlchemistBotManager {
  private counter = 0;

  createBotSeat(existingWings: readonly Wing[]): BotSeatDescriptor {
    this.counter += 1;
    const eastCount = existingWings.filter((w) => w === "east").length;
    const westCount = existingWings.length - eastCount;
    const wing: Wing = eastCount <= westCount ? "east" : "west";
    const name = BOT_ROSTER[(this.counter - 1) % BOT_ROSTER.length] ?? `Bot-${this.counter}`;
    return {
      id: `bot_${this.counter}`,
      name,
      wing,
    };
  }

  computeInput(snapshot: BotWorldSnapshot, botId: string): PlayerInput {
    return decideBotInput(snapshot, botId);
  }
}
