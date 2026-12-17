import { describe, expect, it } from "vitest";
import {
  DEFAULT_WATER,
  drawWater,
  getWaterWave
} from "../src/game/render/water.js";

describe("слой воды", () => {
  it("волна детерминирована и замирает при reducedMotion", () => {
    expect(getWaterWave(100, 0, true)).toBe(0);
    expect(getWaterWave(100, 500, true)).toBe(0);
    expect(getWaterWave(100, 500)).toBe(getWaterWave(100, 500));
    expect(getWaterWave(100, 500)).not.toBe(getWaterWave(100, 900));
  });

  it("палитра по умолчанию содержит цвета воды", () => {
    for (const key of ["surface", "deep", "highlight", "foam"]) {
      expect(DEFAULT_WATER[key].length).toBeGreaterThan(0);
    }
  });

  it("drawWater экспортирована и рисует через переданный контекст", () => {
    const calls = [];
    const ctx = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "createLinearGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "measureText") {
            return () => ({ width: 10 });
          }
          return (...args) => calls.push([prop, args]);
        },
        set() {
          return true;
        }
      }
    );

    drawWater(
      ctx,
      [{ x: 0, y: 0, w: 96, h: 48 }],
      { water: DEFAULT_WATER },
      1000,
      true
    );

    expect(calls.length).toBeGreaterThan(0);
  });
});
