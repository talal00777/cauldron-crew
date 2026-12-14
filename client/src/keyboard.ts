export interface KeyInputState {
  moveX: number;
  moveY: number;
  interact: boolean;
}

export class KeyboardController {
  private readonly pressed = new Set<string>();

  handleKeyDown(key: string): void {
    this.pressed.add(key.toLowerCase());
  }

  handleKeyUp(key: string): void {
    this.pressed.delete(key.toLowerCase());
  }

  reset(): void {
    this.pressed.clear();
  }

  getInput(): KeyInputState {
    const left = this.pressed.has("a") || this.pressed.has("arrowleft");
    const right = this.pressed.has("d") || this.pressed.has("arrowright");
    const up = this.pressed.has("w") || this.pressed.has("arrowup");
    const down = this.pressed.has("s") || this.pressed.has("arrowdown");
    const interact = this.pressed.has(" ") || this.pressed.has("e");

    return {
      moveX: (right ? 1 : 0) - (left ? 1 : 0),
      moveY: (down ? 1 : 0) - (up ? 1 : 0),
      interact,
    };
  }
}
