export function sanitizePlayerName(raw: unknown, fallback = "Alchemist"): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 16);
  return cleaned || fallback;
}

export function parseRawInput(raw: unknown): { moveX: number; moveY: number; interact: boolean } {
  if (!raw || typeof raw !== "object") {
    return { moveX: 0, moveY: 0, interact: false };
  }
  const obj = raw as Record<string, unknown>;
  const moveX = typeof obj.moveX === "number" && Number.isFinite(obj.moveX) ? obj.moveX : 0;
  const moveY = typeof obj.moveY === "number" && Number.isFinite(obj.moveY) ? obj.moveY : 0;
  return {
    moveX: Math.max(-1, Math.min(1, moveX)),
    moveY: Math.max(-1, Math.min(1, moveY)),
    interact: Boolean(obj.interact),
  };
}
