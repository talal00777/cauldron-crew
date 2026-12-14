export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatStabilityHearts(current: number, max: number): string {
  const safeMax = Math.max(0, Math.floor(max));
  const safeCur = Math.max(0, Math.min(safeMax, Math.floor(current)));
  return "♥".repeat(safeCur) + "♡".repeat(safeMax - safeCur);
}

export function formatItemLabel(kind: string, id: string): string {
  if (!kind || !id) return "";
  const cleanName = id.replace(/_/g, " ");
  if (kind === "raw") return `Raw ${cleanName}`;
  if (kind === "prepped") return `Prepped ${cleanName}`;
  if (kind === "flask") return "Empty Flask";
  if (kind === "potion") return cleanName;
  return cleanName;
}
