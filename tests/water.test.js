import { describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import {
  buildWaterRects,
  buildWaterRectsFromLevel,
  getSwimMaxSpeed,
  isInWater,
  stepSwimVelocity
} from "../src/game/water.js";

describe("вода", () => {
  it("склеивает соседние клетки воды в отрезки по рядам", () => {
    const rects = buildWaterRects(["....", "~~~~", ".~~."], 48);
    expect(rects).toEqual([
      { x: 0, y: 48, w: 192, h: 48 },
      { x: 48, y: 96, w: 96, h: 48 }
    ]);
  });

  it("определяет попадание прямоугольника в воду", () => {
    const waters = [{ x: 0, y: 48, w: 192, h: 48 }];
    expect(isInWater({ x: 10, y: 50, w: 20, h: 20 }, waters)).toBe(true);
    expect(isInWater({ x: 10, y: 10, w: 20, h: 20 }, waters)).toBe(false);
    expect(isInWater({ x: 300, y: 50, w: 20, h: 20 }, waters)).toBe(false);
  });

  it("скорость пловца — 0.8 от бега", () => {
    expect(getSwimMaxSpeed(SETTINGS)).toBeCloseTo(
      SETTINGS.playerMaxSpeed * 0.8,
      10
    );
  });

  it("в покое вода подталкивает вверх, вверх быстрее вниз", () => {
    expect(stepSwimVelocity(0, 0, SETTINGS)).toBeLessThan(0);
    expect(stepSwimVelocity(0, -1, SETTINGS)).toBeLessThan(
      stepSwimVelocity(0, 1, SETTINGS)
    );
  });

  it("без кислорода герой тонет, даже если грести вверх", () => {
    expect(SETTINGS.swimSinkAccel).toBeGreaterThan(0);
    let vy = 0;
    for (let i = 0; i < 80; i++) {
      vy = stepSwimVelocity(vy, -1, SETTINGS, true);
    }
    expect(vy).toBeGreaterThan(0);

    let normal = 0;
    for (let i = 0; i < 80; i++) {
      normal = stepSwimVelocity(normal, -1, SETTINGS);
    }
    expect(normal).toBeLessThan(0);
  });

  it("скорость погружения и всплытия ограничена", () => {
    let vy = 0;
    for (let i = 0; i < 200; i++) vy = stepSwimVelocity(vy, 1, SETTINGS);
    expect(vy).toBeLessThanOrEqual(SETTINGS.swimMaxFall);
    expect(vy).toBeCloseTo(SETTINGS.swimMaxFall, 1);

    let up = 0;
    for (let i = 0; i < 200; i++) up = stepSwimVelocity(up, -1, SETTINGS);
    expect(up).toBeGreaterThanOrEqual(SETTINGS.swimMaxUp);
    expect(SETTINGS.swimJumpForce).toBeLessThan(0);
  });
});

describe("вода из слоя уровня", () => {
  it("объект в клетке со слоем воды не делает дыру", () => {
    const rows = [".C..", ".P..", "GGGG"];
    const water = ["~~..", "~~..", "...."];
    const rects = buildWaterRectsFromLevel(rows, water, 48);

    expect(rects).toEqual([
      { x: 0, y: 0, w: 96, h: 48 },
      { x: 0, y: 48, w: 96, h: 48 }
    ]);
  });

  it("земля G перекрывает воду слоя", () => {
    const rects = buildWaterRectsFromLevel(
      ["G...", "G..."],
      ["~~..", "~~.."],
      48
    );

    expect(rects).toEqual([
      { x: 48, y: 0, w: 48, h: 48 },
      { x: 48, y: 48, w: 48, h: 48 }
    ]);
  });

  it("старая вода ~ в rows тоже собирается", () => {
    const rects = buildWaterRectsFromLevel(["..~~"], null, 48);

    expect(rects).toEqual([{ x: 96, y: 0, w: 96, h: 48 }]);
  });
});
