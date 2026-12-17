import { describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import { getBubbleCount, stepOxygen } from "../src/game/oxygen.js";

describe("кислород под водой", () => {
  it("тратится под водой и не уходит в минус", () => {
    expect(SETTINGS.oxygenMax).toBeGreaterThan(0);
    const max = SETTINGS.oxygenMax;
    expect(stepOxygen(max, { inWater: true, swimming: true, max })).toBe(max - 1);
    expect(stepOxygen(1, { inWater: true, swimming: true, max })).toBe(0);
    expect(stepOxygen(0, { inWater: true, swimming: true, max })).toBe(0);
  });

  it("восстанавливается на воздухе и без плавания", () => {
    const max = SETTINGS.oxygenMax;
    expect(stepOxygen(10, { inWater: false, swimming: false, max })).toBe(max);
    expect(stepOxygen(10, { inWater: true, swimming: false, max })).toBe(max);
  });

  it("превращает запас в число заполненных пузырей", () => {
    expect(getBubbleCount(0, 600, 10)).toBe(0);
    expect(getBubbleCount(600, 600, 10)).toBe(10);
    expect(getBubbleCount(300, 600, 10)).toBe(5);
    expect(getBubbleCount(1, 600, 10)).toBe(1);
    expect(getBubbleCount(100, 0, 10)).toBe(0);
    expect(getBubbleCount(100, 600, 0)).toBe(0);
  });
});
