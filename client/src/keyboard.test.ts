import { describe, expect, it } from "vitest";
import { KeyboardController } from "./keyboard.js";

describe("KeyboardController", () => {
  it("maps WASD, Arrow keys, and Space/E into movement and interact inputs", () => {
    const kb = new KeyboardController();
    kb.handleKeyDown("D");
    kb.handleKeyDown("ArrowUp");
    kb.handleKeyDown(" ");
    expect(kb.getInput()).toEqual({ moveX: 1, moveY: -1, interact: true });

    kb.handleKeyUp("d");
    kb.handleKeyUp(" ");
    expect(kb.getInput()).toEqual({ moveX: 0, moveY: -1, interact: false });

    kb.reset();
    expect(kb.getInput()).toEqual({ moveX: 0, moveY: 0, interact: false });
  });
});
