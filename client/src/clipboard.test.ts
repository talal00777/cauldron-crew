import { describe, expect, it } from "vitest";
import { copyToClipboard } from "./clipboard.js";

describe("copyToClipboard helper", () => {
  it("returns true when writeText succeeds and false when unavailable or rejected", async () => {
    let copied = "";
    const ok = await copyToClipboard("https://game.test/?room=ABC123", {
      writeText: async (v) => {
        copied = v;
      },
    });
    expect(ok).toBe(true);
    expect(copied).toBe("https://game.test/?room=ABC123");

    expect(await copyToClipboard("x", undefined)).toBe(false);
    expect(
      await copyToClipboard("x", {
        writeText: async () => {
          throw new Error("denied");
        },
      }),
    ).toBe(false);
  });
});
