import { describe, expect, it } from "vitest";
import pack from "../src/data/worlds-pack.json";
import { getLevelRows } from "../src/data/world-rows.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

const FOREST_IDS = [
  "forest-1",
  "forest-2",
  "forest-3",
  "forest-4",
  "forest-secret"
];
const CAVES_IDS = [
  "caves-1",
  "caves-2",
  "caves-3",
  "caves-4",
  "caves-secret"
];
const LEVEL_IDS = [...FOREST_IDS, ...CAVES_IDS];

function count(rows, char) {
  return rows.join("").split(char).length - 1;
}

function positions(rows, char) {
  const found = [];

  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === char) {
        found.push({ x, y });
      }
    });
  });

  return found;
}

function supportTops(rows) {
  const topRows = new Set();
  const platforms = new Set(["G", "O", "M", "V"]);

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (!platforms.has(rows[y][x])) {
        continue;
      }

      const above = y > 0 ? rows[y - 1][x] : ".";

      if (above !== "G") {
        topRows.add(y);
      }
    }
  }

  return topRows;
}

describe("пак миров: лес", () => {
  it("содержит пять уровней леса", () => {
    expect(LEVEL_IDS).toHaveLength(10);
    expect(Object.keys(pack.levels)).toEqual(LEVEL_IDS);
    expect(Object.keys(pack.levels).slice(0, 5)).toEqual(FOREST_IDS);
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
      expect(validateLevelRows(rows).warnings, id).toEqual([]);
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
    expect(getLevelRows("caves-1")).toHaveLength(24);
    expect(getLevelRows("nope")).toBeNull();
  });
});

describe("пак миров: Хрустальные пещеры", () => {
  it("все пещерные карты 120×24 и валидны", () => {
    for (const id of CAVES_IDS) {
      const rows = pack.levels[id];

      expect(rows, id).toBeTruthy();
      expect(rows.length, id).toBe(24);
      expect(rows[0].length, id).toBeGreaterThanOrEqual(116);
      expect(rows[0].length, id).toBeLessThanOrEqual(120);
      expect(validateLevelRows(rows).errors, id).toEqual([]);
      expect(validateLevelRows(rows).warnings, id).toEqual([]);
      expect(isFinishReachable(rows).reachable, id).toBe(true);
    }
  });

  it("контракт способностей, воды и врагов пещер", () => {
    expect(count(pack.levels["caves-1"], "~")).toBeGreaterThanOrEqual(12);
    expect(count(pack.levels["caves-2"], "~")).toBeGreaterThanOrEqual(24);
    expect(count(pack.levels["caves-3"], "~")).toBeGreaterThanOrEqual(28);
    expect(count(pack.levels["caves-4"], "~")).toBeGreaterThanOrEqual(18);
    expect(count(pack.levels["caves-secret"], "~")).toBeGreaterThanOrEqual(24);

    for (const id of CAVES_IDS) {
      const rows = pack.levels[id];
      const enemies =
        count(rows, "E") + count(rows, "T") + count(rows, "^") + count(rows, "%");
      const coins = count(rows, "C");
      const checkpoints = count(rows, "F");

      expect(count(rows, "%"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "Y"), id).toBe(0);
      expect(enemies, id).toBeGreaterThanOrEqual(7);
      expect(enemies, id).toBeLessThanOrEqual(14);
      expect(checkpoints, id).toBeGreaterThanOrEqual(4);
      expect(checkpoints, id).toBeLessThanOrEqual(5);

      if (id === "caves-secret") {
        expect(coins, id).toBeGreaterThanOrEqual(30);
      } else {
        expect(coins, id).toBeGreaterThanOrEqual(42);
        expect(coins, id).toBeLessThanOrEqual(65);
      }
    }

    expect(count(pack.levels["caves-1"], "2")).toBe(0);
    expect(count(pack.levels["caves-2"], "2")).toBe(1);
    expect(count(pack.levels["caves-3"], "2")).toBe(0);
    expect(count(pack.levels["caves-4"], "2")).toBe(0);
    expect(count(pack.levels["caves-secret"], "2")).toBe(0);

    expect(count(pack.levels["caves-3"], "*")).toBe(1);
    expect(count(pack.levels["caves-1"], "*")).toBe(0);
    expect(count(pack.levels["caves-2"], "*")).toBe(0);
    expect(count(pack.levels["caves-4"], "*")).toBe(0);
    expect(count(pack.levels["caves-secret"], "*")).toBe(0);

    expect(count(pack.levels["caves-4"], "Z")).toBe(1);
    expect(count(pack.levels["caves-1"], "Z")).toBe(0);
    expect(count(pack.levels["caves-2"], "Z")).toBe(0);
    expect(count(pack.levels["caves-3"], "Z")).toBe(0);
    expect(count(pack.levels["caves-secret"], "Z")).toBe(0);

    const boss = positions(pack.levels["caves-4"], "Z")[0];
    const exit = positions(pack.levels["caves-4"], "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);
  });

  it("старт, чекпоинты, босс и кристалл стоят на земле", () => {
    for (const id of CAVES_IDS) {
      const rows = pack.levels[id];

      for (const char of ["P", "F", "X", "Z", "2"]) {
        for (const cell of positions(rows, char)) {
          expect(
            rows[cell.y + 1]?.[cell.x],
            `${id}: ${char} на (${cell.x},${cell.y}) не на земле`
          ).toBe("G");
        }
      }
    }
  });

  it("пещеры высокие и многоярусные, с вертикальными связками", () => {
    for (const id of CAVES_IDS) {
      const rows = pack.levels[id];
      const tops = supportTops(rows);
      const heights = [...tops].sort((a, b) => a - b);
      const connectors = count(rows, "H") + count(rows, "V") + count(rows, "M");

      expect(connectors, id).toBeGreaterThanOrEqual(5);
      expect(count(rows, "V"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "H"), id).toBeGreaterThanOrEqual(1);
      expect(heights.length, id).toBeGreaterThanOrEqual(5);
      expect(Math.min(...heights), id).toBeLessThanOrEqual(8);
      expect(Math.max(...heights), id).toBeGreaterThanOrEqual(20);
    }
  });
});
