import { describe, expect, it } from "vitest";
import { detectInteractEdge } from "./interactEdge.js";

describe("interact rising-edge helper", () => {
  it("triggers justPressed only on false -> true transition while preserving hold state", () => {
    expect(detectInteractEdge(false, false)).toEqual({ justPressed: false, holding: false });
    expect(detectInteractEdge(false, true)).toEqual({ justPressed: true, holding: true });
    expect(detectInteractEdge(true, true)).toEqual({ justPressed: false, holding: true });
    expect(detectInteractEdge(true, false)).toEqual({ justPressed: false, holding: false });
  });
});
