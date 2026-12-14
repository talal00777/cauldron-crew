import { describe, expect, it } from "vitest";
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, generateRoomCode } from "./roomCode.js";

describe("room code generator", () => {
  it("generates 6-character codes excluding ambiguous characters", () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(ROOM_CODE_LENGTH);
    expect(code).not.toMatch(/[01ILO]/);
    for (const ch of code) {
      expect(ROOM_CODE_ALPHABET).toContain(ch);
    }
  });

  it("is deterministic with an injected RNG", () => {
    let i = 0;
    const seq = [0, 0.2, 0.4, 0.6, 0.8, 0.99];
    const rng = () => seq[i++ % seq.length] ?? 0;
    expect(generateRoomCode(rng)).toBe(
      generateRoomCode(() => {
        const vals = [0, 0.2, 0.4, 0.6, 0.8, 0.99];
        return vals[(i++ - 6 + vals.length * 10) % vals.length] ?? 0;
      }),
    );
  });
});
