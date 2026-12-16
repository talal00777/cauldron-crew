import { describe, expect, it } from "vitest";
import { loadSavedNickname, saveNickname } from "./storage.js";

describe("nickname storage helper", () => {
  it("persists and reloads trimmed nicknames and handles missing storage safely", () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
    };
    expect(loadSavedNickname("Alchemist", store)).toBe("Alchemist");
    saveNickname("  Merlin  ", store);
    expect(loadSavedNickname("Alchemist", store)).toBe("Merlin");
    expect(loadSavedNickname("Fallback", undefined)).toBe("Fallback");
  });
});
