import { beforeEach, describe, expect, it } from "vitest";
import { state } from "../src/core/state.js";
import {
  ABILITY_CELEBRATION_FRAMES,
  startAbilityCelebration,
  stepAbilityCelebration
} from "../src/game/celebration.js";

beforeEach(() => {
  state.abilityCelebration = null;
});

describe("праздник при получении способности", () => {
  it("запускается с нужной способностью и длительностью", () => {
    const celebration = startAbilityCelebration("hook");

    expect(ABILITY_CELEBRATION_FRAMES).toBe(80);
    expect(celebration.ability).toBe("hook");
    expect(celebration.timer).toBe(ABILITY_CELEBRATION_FRAMES);
    expect(stepAbilityCelebration()).toBe(true);
    expect(state.abilityCelebration.timer).toBe(ABILITY_CELEBRATION_FRAMES - 1);
  });

  it("замирает на отпущенное время и потом сбрасывается", () => {
    startAbilityCelebration("glide");

    for (let index = 0; index < ABILITY_CELEBRATION_FRAMES - 1; index++) {
      expect(stepAbilityCelebration()).toBe(true);
    }

    expect(stepAbilityCelebration()).toBe(false);
    expect(state.abilityCelebration).toBeNull();
  });

  it("без активного праздника ничего не делает", () => {
    expect(stepAbilityCelebration()).toBe(false);
    expect(state.abilityCelebration).toBeNull();
  });
});
