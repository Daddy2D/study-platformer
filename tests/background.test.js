import { describe, expect, it } from "vitest";
import { BIOME_KITS } from "../src/game/render/biomes.js";
import { drawBackground, drawWeather } from "../src/game/render/background.js";

function createMockContext() {
  const ctx = {
    canvas: { width: 960, height: 540 },
    calls: 0,
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    }
  };

  return new Proxy(ctx, {
    get(target, prop) {
      if (prop in target) {
        return target[prop];
      }
      return () => {
        target.calls += 1;
      };
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
}

describe("фон и погода", () => {
  it("все биомы рисуются без ошибок, reduced-motion отключает погоду", () => {
    for (const [id, kit] of Object.entries(BIOME_KITS)) {
      const normal = createMockContext();
      expect(() => {
        drawBackground(normal, kit, 120, 40, 1000, false);
        drawWeather(normal, kit, 120, 40, 1000, false);
      }, id).not.toThrow();
      expect(normal.calls, id).toBeGreaterThan(0);

      const calm = createMockContext();
      expect(() => {
        drawBackground(calm, kit, 120, 40, 1000, true);
      }, id).not.toThrow();
      const beforeWeather = calm.calls;
      drawWeather(calm, kit, 120, 40, 1000, true);
      expect(calm.calls, `${id}: погода при reduced-motion`).toBe(beforeWeather);
    }
  });
});
