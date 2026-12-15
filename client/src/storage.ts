const NICKNAME_KEY = "cauldron_crew_nickname";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSavedNickname(
  fallback = "Alchemist",
  storage: StorageLike | undefined = typeof localStorage !== "undefined" ? localStorage : undefined,
): string {
  try {
    const val = storage?.getItem(NICKNAME_KEY)?.trim();
    return val ? val.slice(0, 16) : fallback;
  } catch {
    return fallback;
  }
}

export function saveNickname(
  name: string,
  storage: StorageLike | undefined = typeof localStorage !== "undefined" ? localStorage : undefined,
): void {
  try {
    const trimmed = name.trim().slice(0, 16);
    if (trimmed) storage?.setItem(NICKNAME_KEY, trimmed);
  } catch {
    // Ignore restricted storage environments
  }
}
