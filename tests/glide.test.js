import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SETTINGS } from "../src/core/settings.js";
import { shouldGlide, stepGlideVelocity } from "../src/game/glide.js";

describe("планер", () => {
  it("планирует только с крыльями в падении", () => {
    const base = {
      hasGlide: true,
      onGround: false,
      vy: 3,
      jumpHeld: true,
      swimming: false,
      climbing: false
    };

    expect(shouldGlide(base)).toBe(true);
    expect(shouldGlide({ ...base, hasGlide: false })).toBe(false);
    expect(shouldGlide({ ...base, jumpHeld: false })).toBe(false);
    expect(shouldGlide({ ...base, onGround: true })).toBe(false);
    expect(shouldGlide({ ...base, vy: 0 })).toBe(false);
    expect(shouldGlide({ ...base, vy: -3 })).toBe(false);
    expect(shouldGlide({ ...base, swimming: true })).toBe(false);
    expect(shouldGlide({ ...base, climbing: true })).toBe(false);
  });

  it("ограничивает скорость падения 2.2 и не меняет подъём", () => {
    expect(stepGlideVelocity(4.5, 2.2)).toBe(2.2);
    expect(stepGlideVelocity(2.2, 2.2)).toBe(2.2);
    expect(stepGlideVelocity(1.1, 2.2)).toBe(1.1);
    expect(stepGlideVelocity(-2, 2.2)).toBe(-2);
    expect(SETTINGS.glideMaxFall).toBe(2.2);
    expect(DEFAULT_SETTINGS.glideMaxFall).toBe(2.2);
  });
});
