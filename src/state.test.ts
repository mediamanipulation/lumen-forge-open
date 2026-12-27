import { describe, expect, it } from "vitest";
import { EFFECT_LIST, EFFECTS } from "./effects";
import { initialState, reducer } from "./state";

describe("reducer", () => {
  it("won't switch to the hidden image effect", () => {
    // Registered, so sources resolve it, but not a forge.
    expect(EFFECTS.image).toBeDefined();
    expect(EFFECT_LIST.some((e) => e.id === "image")).toBe(false);
    const s = initialState();
    expect(reducer(s, { type: "effect", id: "image" }).effectId).toBe(EFFECT_LIST[0].id);
    expect(reducer(s, { type: "effect", id: EFFECT_LIST[1].id }).effectId).toBe(EFFECT_LIST[1].id);
  });
});
