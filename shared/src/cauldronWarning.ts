export const CAULDRON_IDLE_WARN_SECONDS = 8;

export function isCauldronIdleUrgent(
  status: "idle" | "brewing" | "ready",
  readyElapsedSeconds: number,
): boolean {
  return status === "ready" && readyElapsedSeconds >= CAULDRON_IDLE_WARN_SECONDS;
}
