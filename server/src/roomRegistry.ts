export class RoomCodeRegistry {
  private readonly codeToRoomId = new Map<string, string>();
  private readonly roomIdToCode = new Map<string, string>();

  register(code: string, roomId: string): boolean {
    const normalized = code.trim().toUpperCase();
    if (!normalized || this.codeToRoomId.has(normalized)) return false;
    this.codeToRoomId.set(normalized, roomId);
    this.roomIdToCode.set(roomId, normalized);
    return true;
  }

  resolve(code: string): string | null {
    return this.codeToRoomId.get(code.trim().toUpperCase()) ?? null;
  }

  releaseByRoomId(roomId: string): void {
    const code = this.roomIdToCode.get(roomId);
    if (code) {
      this.codeToRoomId.delete(code);
      this.roomIdToCode.delete(roomId);
    }
  }

  size(): number {
    return this.codeToRoomId.size;
  }
}
