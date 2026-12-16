import { Client, type Room } from "@colyseus/sdk";
import type { Wing } from "@cauldron-crew/shared";
import { buildWsEndpoint, normalizeRoomCode } from "./roomLink.js";

const RECONNECT_KEY = "cauldron_crew_reconnect_token";

export interface JoinOptions {
  name: string;
  wing?: Wing;
  roomCode?: string;
}

export function formatJoinError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  if (/not found|404/i.test(raw)) return "Room code not found. Double-check the 6-character code.";
  if (/locked|full|maxClients/i.test(raw)) return "That workshop room is already full (4/4).";
  return raw || "Unable to connect to the game server.";
}

export class WorkshopNetworkClient {
  private readonly client: Client;
  public room: Room | null = null;

  constructor(endpoint?: string) {
    const url =
      endpoint ??
      (typeof window !== "undefined"
        ? window.location.port === "5173"
          ? "ws://localhost:2567"
          : buildWsEndpoint(window.location)
        : "ws://localhost:2567");
    this.client = new Client(url);
  }

  async createRoom(name: string): Promise<Room> {
    try {
      const room = await this.client.create("workshop", { name: name.trim() || "Alchemist" });
      this.attachRoom(room);
      return room;
    } catch (err) {
      throw new Error(formatJoinError(err));
    }
  }

  async joinByCode(code: string, name: string): Promise<Room> {
    try {
      const room = await this.client.joinById(normalizeRoomCode(code), {
        name: name.trim() || "Alchemist",
      });
      this.attachRoom(room);
      return room;
    } catch (err) {
      throw new Error(formatJoinError(err));
    }
  }

  async tryReconnect(): Promise<Room | null> {
    if (typeof sessionStorage === "undefined") return null;
    const token = sessionStorage.getItem(RECONNECT_KEY);
    if (!token) return null;
    try {
      const room = await this.client.reconnect(token);
      this.attachRoom(room);
      return room;
    } catch {
      sessionStorage.removeItem(RECONNECT_KEY);
      return null;
    }
  }

  sendInput(moveX: number, moveY: number, interact: boolean): void {
    this.room?.send("input", { moveX, moveY, interact });
  }

  sendAction(type: string, payload?: unknown): void {
    this.room?.send(type, payload);
  }

  async leave(): Promise<void> {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(RECONNECT_KEY);
    }
    const active = this.room;
    this.room = null;
    if (active) await active.leave();
  }

  private attachRoom(room: Room): void {
    this.room = room;
    if (typeof sessionStorage !== "undefined" && room.reconnectionToken) {
      sessionStorage.setItem(RECONNECT_KEY, room.reconnectionToken);
    }
  }
}
