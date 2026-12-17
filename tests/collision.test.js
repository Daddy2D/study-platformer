import { beforeEach, describe, expect, it } from "vitest";
import { state } from "../src/core/state.js";
import { blockedAt, forSolidRects, solidAt } from "../src/game/collision.js";

const CELL = { x: 100, y: 100, w: 48, h: 48 };

beforeEach(() => {
  state.solids = [{ x: 0, y: 0, w: 48, h: 48 }];
  state.doors = [];
  state.gates = [];
  state.pushBlocks = [];
  state.breakableBlocks = [];
});

function solidRects() {
  const rects = [];
  forSolidRects(rect => rects.push(rect));
  return rects;
}

describe("столкновения с новыми объектами", () => {
  it("закрытая решётка твёрдая, открытая — нет", () => {
    const gate = { ...CELL, group: "gold", open: false };
    state.gates = [gate];

    expect(solidAt(110, 120)).toBe(true);
    expect(blockedAt({ x: 90, y: 90, w: 20, h: 20 })).toBe(true);
    expect(solidRects()).toContain(gate);

    gate.open = true;
    expect(solidAt(110, 120)).toBe(false);
    expect(blockedAt({ x: 90, y: 90, w: 20, h: 20 })).toBe(false);
    expect(solidRects()).not.toContain(gate);
  });

  it("толкаемый блок всегда твёрдый", () => {
    const block = { ...CELL };
    state.pushBlocks = [block];

    expect(solidAt(110, 120)).toBe(true);
    expect(blockedAt({ x: 90, y: 90, w: 20, h: 20 })).toBe(true);
    expect(solidRects()).toContain(block);
  });

  it("старые двери работают как раньше", () => {
    const door = { x: 100, y: 100, w: 48, h: 48, open: false };
    state.doors = [door];

    expect(solidAt(110, 120)).toBe(true);
    expect(solidRects()).toContain(door);

    door.open = true;
    expect(solidAt(110, 120)).toBe(false);
    expect(solidRects()).not.toContain(door);
  });

  it("обычные твёрдые клетки на месте", () => {
    expect(solidAt(10, 10)).toBe(true);
    expect(solidAt(10, 100)).toBe(false);
    expect(solidRects()).toHaveLength(1);
  });

  it("целый разрушаемый блок держит игрока, сломанный — нет", () => {
    const block = { ...CELL, broken: false };
    state.breakableBlocks = [block];

    expect(blockedAt({ x: 90, y: 90, w: 20, h: 20 })).toBe(true);

    block.broken = true;
    expect(blockedAt({ x: 90, y: 90, w: 20, h: 20 })).toBe(false);
  });
});
