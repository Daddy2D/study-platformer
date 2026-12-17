import { describe, expect, it } from "vitest";
import { BIOME_KITS } from "../src/game/render/biomes.js";
import {
  collectSolidCells,
  drawSolidDecor,
  drawSolidTile,
  getDecorKind,
  getTileEdgeMask,
  getTileVariant
} from "../src/game/render/tiles.js";

function solidAt(set) {
  return (cx, cy) => set.has(`${cx},${cy}`);
}

describe("автокрая тайлов", () => {
  it("одиночная клетка открыта со всех сторон", () => {
    const mask = getTileEdgeMask(solidAt(new Set(["5,5"])), 5, 5);

    expect(mask).toEqual({
      top: true,
      right: true,
      bottom: true,
      left: true,
      topLeft: true,
      topRight: true,
      bottomLeft: true,
      bottomRight: true
    });
  });

  it("сосед справа закрывает правую сторону", () => {
    const mask = getTileEdgeMask(solidAt(new Set(["5,5", "6,5"])), 5, 5);

    expect(mask.right).toBe(false);
    expect(mask.left).toBe(true);
    expect(mask.top).toBe(true);
    expect(mask.bottom).toBe(true);
    expect(mask.topRight).toBe(true);
  });

  it("сосед сверху и по диагонали закрывают свои флаги", () => {
    const mask = getTileEdgeMask(
      solidAt(new Set(["5,5", "5,4", "6,4"])),
      5,
      5
    );

    expect(mask.top).toBe(false);
    expect(mask.topRight).toBe(false);
    expect(mask.right).toBe(true);
    expect(mask.topLeft).toBe(true);
  });

  it("вариант детерминирован и лежит в 0..5", () => {
    expect(getTileVariant(3, 4, 7)).toBe(getTileVariant(3, 4, 7));

    const variants = new Set();

    for (let x = 0; x < 30; x++) {
      for (let y = 0; y < 10; y++) {
        const variant = getTileVariant(x, y, 7);

        expect(Number.isInteger(variant)).toBe(true);
        expect(variant).toBeGreaterThanOrEqual(0);
        expect(variant).toBeLessThanOrEqual(5);
        variants.add(variant);
      }
    }

    expect(variants.size).toBe(6);
  });

  it("collectSolidCells собирает клетки и убирает дубли", () => {
    const cells = collectSolidCells([
      { x: 0, y: 0, w: 48, h: 48 },
      { x: 0, y: 0, w: 48, h: 48 },
      { x: 48, y: 0, w: 48, h: 48 },
      { x: 96, y: 96, w: 48, h: 96 }
    ]);

    expect(cells).toBeInstanceOf(Set);
    expect(cells.size).toBe(4);
    expect(cells.has("0,0")).toBe(true);
    expect(cells.has("1,0")).toBe(true);
    expect(cells.has("2,2")).toBe(true);
    expect(cells.has("2,3")).toBe(true);
  });

  it("функции отрисовки экспортированы", () => {
    expect(typeof drawSolidTile).toBe("function");
    expect(typeof drawSolidDecor).toBe("function");
  });

  it("пещерный декор рисуется без ошибок", () => {
    let calls = 0;
    const ctx = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "createLinearGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "createRadialGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "measureText") {
            return () => ({ width: 10 });
          }
          return () => {
            calls += 1;
          };
        },
        set() {
          return true;
        }
      }
    );
    const mask = {
      top: true,
      right: true,
      bottom: true,
      left: true,
      topLeft: true,
      topRight: true,
      bottomLeft: true,
      bottomRight: true
    };

    expect(() => {
      drawSolidTile(ctx, BIOME_KITS.caves, { x: 48, y: 96 }, mask, 0, 0);
      drawSolidDecor(ctx, BIOME_KITS.caves, { x: 48, y: 96 }, 0);
    }).not.toThrow();
    expect(calls).toBeGreaterThan(0);
  });

  it("снежный декор рисуется без ошибок", () => {
    let calls = 0;
    const ctx = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "createLinearGradient" || prop === "createRadialGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "measureText") {
            return () => ({ width: 10 });
          }
          return () => {
            calls += 1;
          };
        },
        set() {
          return true;
        }
      }
    );
    const mask = {
      top: true,
      right: true,
      bottom: true,
      left: true,
      topLeft: true,
      topRight: true,
      bottomLeft: true,
      bottomRight: true
    };

    expect(() => {
      drawSolidTile(ctx, BIOME_KITS.snow, { x: 48, y: 96 }, mask, 0, 0);

      for (const variant of [0, 2, 4]) {
        drawSolidDecor(ctx, BIOME_KITS.snow, { x: 48, y: 96 }, variant);
      }
    }).not.toThrow();
    expect(calls).toBeGreaterThan(0);
  });
});

describe("небесный декор", () => {
  it("облако, камень и водопад рисуются без ошибок", () => {
    let calls = 0;
    const ctx = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "createLinearGradient" || prop === "createRadialGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "measureText") {
            return () => ({ width: 10 });
          }
          return () => {
            calls += 1;
          };
        },
        set() {
          return true;
        }
      }
    );
    const mask = {
      top: true,
      right: true,
      bottom: true,
      left: true,
      topLeft: true,
      topRight: true,
      bottomLeft: true,
      bottomRight: true
    };

    expect(() => {
      for (let variant = 0; variant < 6; variant++) {
        drawSolidTile(ctx, BIOME_KITS.sky, { x: 48, y: 96 }, mask, variant, 0);
        drawSolidDecor(ctx, BIOME_KITS.sky, { x: 48, y: 96 }, variant);
      }
    }).not.toThrow();
    expect(calls).toBeGreaterThan(0);
  });
});

describe("замковый декор", () => {
  it("камень, факел, знамя и окно рисуются без ошибок", () => {
    let calls = 0;
    const ctx = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "createLinearGradient" || prop === "createRadialGradient") {
            return () => ({ addColorStop() {} });
          }
          if (prop === "measureText") {
            return () => ({ width: 10 });
          }
          return () => {
            calls += 1;
          };
        },
        set() {
          return true;
        }
      }
    );
    const mask = {
      top: true,
      right: true,
      bottom: true,
      left: true,
      topLeft: true,
      topRight: true,
      bottomLeft: true,
      bottomRight: true
    };

    expect(() => {
      for (let variant = 0; variant < 12; variant++) {
        drawSolidTile(ctx, BIOME_KITS.castle, { x: 48, y: 96 }, mask, variant, 0);
        drawSolidDecor(ctx, BIOME_KITS.castle, { x: 48, y: 96 }, variant);
      }
    }).not.toThrow();
    expect(calls).toBeGreaterThan(0);
  });

  it("все виды замкового декора выбираются по чётным вариантам", () => {
    const decor = BIOME_KITS.castle.tiles.decor;
    const picked = new Set();

    for (let variant = 0; variant < 16; variant++) {
      const kind = getDecorKind(decor, variant);
      if (kind) {
        picked.add(kind);
      }
    }

    expect(decor).toEqual(["stone", "torch", "banner", "window"]);
    expect([...picked].sort()).toEqual([...decor].sort());
  });
});
