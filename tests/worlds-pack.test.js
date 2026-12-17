import { describe, expect, it } from "vitest";
import pack from "../src/data/worlds-pack.json";
import { getLevelRows } from "../src/data/world-rows.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

const LEVEL_IDS = [
  "forest-1",
  "forest-2",
  "forest-3",
  "forest-4",
  "forest-secret"
];

function count(rows, char) {
  return rows.join("").split(char).length - 1;
}

describe("пак миров: лес", () => {
  it("содержит пять уровней леса", () => {
    expect(Object.keys(pack.levels)).toEqual(LEVEL_IDS);
    expect(pack.version).toBe(1);
  });

  it("все карты прямоугольные, в границах 90–120 × 18–24", () => {
    for (const id of LEVEL_IDS) {
      const rows = pack.levels[id];
      const width = rows[0].length;

      expect(rows.every(row => row.length === width), id).toBe(true);
      expect(width, id).toBeGreaterThanOrEqual(90);
      expect(width, id).toBeLessThanOrEqual(120);
      expect(rows.length, id).toBeGreaterThanOrEqual(18);
      expect(rows.length, id).toBeLessThanOrEqual(24);
    }
  });

  it("карты валидны и финиш достижим", () => {
    for (const id of LEVEL_IDS) {
      const rows = pack.levels[id];

      expect(validateLevelRows(rows).errors, id).toEqual([]);
      expect(isFinishReachable(rows).reachable, id).toBe(true);
    }
  });

  it("контракт уровня лес соблюдён", () => {
    const first = pack.levels["forest-1"];
    const second = pack.levels["forest-2"];
    const third = pack.levels["forest-3"];
    const fourth = pack.levels["forest-4"];
    const secret = pack.levels["forest-secret"];

    expect(count(first, "Y")).toBe(0);
    expect(count(first, "U")).toBeGreaterThanOrEqual(1);
    expect(count(first, "I")).toBeGreaterThanOrEqual(1);

    expect(count(second, "1")).toBe(1);
    expect(count(second, "Y")).toBeGreaterThanOrEqual(3);

    expect(count(third, "*")).toBe(1);
    expect(count(third, "Q")).toBeGreaterThanOrEqual(1);
    expect(count(third, "J")).toBeGreaterThanOrEqual(1);

    expect(count(fourth, "Z")).toBe(1);
    expect(count(fourth, "X")).toBe(1);

    expect(count(secret, "C")).toBeGreaterThanOrEqual(20);
    expect(count(secret, "Y") + count(secret, "J") + count(secret, "I")).toBeGreaterThan(0);
  });

  it("getLevelRows отдаёт строки и null для неизвестного", () => {
    expect(Array.isArray(getLevelRows("forest-1"))).toBe(true);
    expect(getLevelRows("forest-1")).toHaveLength(20);
    expect(getLevelRows("nope")).toBeNull();
  });
});
