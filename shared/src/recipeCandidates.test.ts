import { describe, expect, it } from "vitest";
import { getCandidateRecipes } from "./recipeCandidates.js";

describe("cauldron candidate recipe preview", () => {
  it("returns matching completable recipes for partial ingredient lists", () => {
    const fromMoonleaf = getCandidateRecipes(["moonleaf"]).map((r) => r.id);
    expect(fromMoonleaf).toContain("healing_draught");
    expect(fromMoonleaf).toContain("flame_tonic");
    expect(fromMoonleaf).toContain("phoenix_elixir");
    expect(fromMoonleaf).not.toContain("frost_elixir");

    expect(getCandidateRecipes(["moonleaf", "emberroot"]).map((r) => r.id)).toEqual([
      "flame_tonic",
      "phoenix_elixir",
    ]);
  });
});
