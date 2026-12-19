import { describe, expect, it } from "vitest";
import {
  RANDOM_LABYRINTH_BIOMES,
  createRandomLabyrinthLevel,
  createRandomSeed,
  normalizeRandomSeed
} from "../src/game/random-labyrinth.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";
import {
  LABYRINTH_COMPLEXITIES,
  LABYRINTH_STYLES
} from "../src/core/labyrinth-generator.js";

describe("случайный лабиринт", () => {
  it("детерминирован сидом и всегда даёт карту 64×40", () => {
    const first = createRandomLabyrinthLevel(123456789);
    const second = createRandomLabyrinthLevel(123456789);
    const other = createRandomLabyrinthLevel(987654321);

    expect(first.rows).toEqual(second.rows);
    expect(first.water).toEqual(second.water);
    expect(first.biome).toBe(second.biome);
    expect(first.complexity).toBe(second.complexity);
    expect(first.rows).not.toEqual(other.rows);

    expect(first.name).toBe("Лабиринт · сид 123456789");
    expect(first.note).toContain("123456789");
    expect(first.author).toBe("");
    expect(first.rows).toHaveLength(40);
    expect(first.rows.every(row => row.length === 64)).toBe(true);
    expect(first.water).toHaveLength(40);
    expect(first.rows.join("")).toContain("P");
    expect(first.rows.join("")).toContain("X");
  });

  it("выбирает допустимые биом, стиль, сложность и способности", () => {
    for (const seed of [1, 2, 3, 42, 777, 123456789]) {
      const level = createRandomLabyrinthLevel(seed);
      const check = validateLevelRows(level.rows, level.water);

      expect(RANDOM_LABYRINTH_BIOMES, `сид ${seed}`).toContain(level.biome);
      expect(LABYRINTH_STYLES, `сид ${seed}`).toContain(level.style);
      expect(LABYRINTH_COMPLEXITIES, `сид ${seed}`).toContain(level.complexity);
      expect(Object.keys(level.abilities).sort(), `сид ${seed}`).toEqual([
        "glide",
        "hook",
        "push",
        "swim"
      ]);
      expect(
        Object.values(level.abilities).every(value => typeof value === "boolean"),
        `сид ${seed}`
      ).toBe(true);
      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(
        isFinishReachable(level.rows, { jumpRise: 2, glide: false }).reachable,
        `сид ${seed}`
      ).toBe(true);
    }
  });

  it("нормализует сид и создаёт случайный в диапазоне", () => {
    expect(normalizeRandomSeed("42")).toBe(42);
    expect(normalizeRandomSeed(-5)).toBeGreaterThanOrEqual(1);
    expect(normalizeRandomSeed("abc")).toBeGreaterThanOrEqual(1);
    expect(normalizeRandomSeed(9999999999)).toBe(999999999);

    for (let index = 0; index < 20; index++) {
      const seed = createRandomSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(1);
      expect(seed).toBeLessThanOrEqual(999999999);
    }
  });
});
