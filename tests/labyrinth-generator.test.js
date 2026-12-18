import { describe, expect, it } from "vitest";
import {
  DEMO_LABYRINTH_SEED,
  LABYRINTH_HEIGHT,
  LABYRINTH_WIDTH,
  createSeededRandom,
  describeLabyrinthMetrics,
  generateLabyrinthLevel
} from "../src/core/labyrinth-generator.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

function count(rows, char) {
  return rows.join("").split(char).length - 1;
}

describe("генератор лабиринта", () => {
  it("сид детерминирует и карту, и метрики", () => {
    const first = generateLabyrinthLevel({ seed: 12345 });
    const second = generateLabyrinthLevel({ seed: 12345 });
    const other = generateLabyrinthLevel({ seed: 54321 });

    expect(first.rows).toEqual(second.rows);
    expect(first.metrics).toEqual(second.metrics);
    expect(first.rows).not.toEqual(other.rows);

    const rngA = createSeededRandom(7);
    const rngB = createSeededRandom(7);
    expect([rngA(), rngA(), rngA()]).toEqual([rngB(), rngB(), rngB()]);
  });

  it("демо-уровень 64×40 корректен, проходим и нелинеен", () => {
    const level = generateLabyrinthLevel({ seed: DEMO_LABYRINTH_SEED });
    const { rows, metrics, water } = level;

    expect(level.width).toBe(LABYRINTH_WIDTH);
    expect(level.height).toBe(LABYRINTH_HEIGHT);
    expect(rows).toHaveLength(40);
    expect(rows.every(row => row.length === 64)).toBe(true);
    expect(water).toHaveLength(40);

    const check = validateLevelRows(rows, water);
    expect(check.errors).toEqual([]);
    expect(check.warnings).toEqual([]);

    expect(count(rows, "P")).toBe(1);
    expect(count(rows, "X")).toBe(1);
    expect(isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable).toBe(true);
    expect(isFinishReachable(rows, { jumpRise: 5 }).reachable).toBe(true);

    expect(metrics.rooms).toBe(30);
    expect(metrics.loops).toBeGreaterThanOrEqual(4);
    expect(metrics.verticalLinks).toBeGreaterThanOrEqual(4);
    expect(metrics.deadEndRooms).toBeGreaterThanOrEqual(2);
    expect(metrics.pathRooms).toBeGreaterThanOrEqual(5);
    expect(metrics.branchRooms).toBeGreaterThanOrEqual(3);
    expect(metrics.startRoom).not.toEqual(metrics.finishRoom);
    expect(metrics.reachable).toBe(true);
    expect(metrics.validationErrors).toEqual([]);
    expect(metrics.validationWarnings).toEqual([]);
    expect(describeLabyrinthMetrics(metrics)).toContain("петель");
  });

  it("старт и финиш стоят на полу, чекпоинты и враги есть", () => {
    const { rows } = generateLabyrinthLevel({ seed: DEMO_LABYRINTH_SEED });

    for (const char of ["P", "X", "F", "C", "E"]) {
      for (let y = 0; y < rows.length; y++) {
        for (let x = 0; x < rows[y].length; x++) {
          if (rows[y][x] !== char) continue;
          expect(rows[y + 1]?.[x], `${char} (${x},${y})`).toBe("G");
        }
      }
    }

    expect(count(rows, "F")).toBeGreaterThanOrEqual(2);
    expect(count(rows, "C")).toBeGreaterThanOrEqual(30);
    expect(count(rows, "E")).toBeGreaterThanOrEqual(6);
  });

  it("на разных сидах старт и финиш бывают с разных сторон", () => {
    const startColumns = new Set();
    const finishColumns = new Set();
    const startFloors = new Set();
    const finishFloors = new Set();

    for (let seed = 1; seed <= 24; seed++) {
      const { rows, metrics } = generateLabyrinthLevel({ seed });
      expect(metrics.reachable, `сид ${seed}`).toBe(true);
      expect(metrics.validationErrors, `сид ${seed}`).toEqual([]);
      expect(metrics.loops, `сид ${seed}`).toBeGreaterThanOrEqual(4);
      expect(metrics.pathRooms, `сид ${seed}`).toBeGreaterThanOrEqual(5);

      startColumns.add(Math.floor(metrics.startRoom.column / 3));
      finishColumns.add(Math.floor(metrics.finishRoom.column / 3));
      startFloors.add(metrics.startRoom.floor);
      finishFloors.add(metrics.finishRoom.floor);

      const startRow = metrics.startCell.y;
      const finishRow = metrics.finishCell.y;
      expect(rows[startRow][metrics.startCell.x]).toBe("P");
      expect(rows[finishRow][metrics.finishCell.x]).toBe("X");
    }

    expect(startColumns.size).toBeGreaterThanOrEqual(2);
    expect(startFloors.size).toBeGreaterThanOrEqual(2);
    expect(finishColumns.size).toBeGreaterThanOrEqual(2);
    expect(finishFloors.size).toBeGreaterThanOrEqual(2);
  });
});
