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

const ALLOWED_SIZES = new Set(["48x32", "64x40", "80x40"]);

function sizeOf(level) {
  return `${level.width}x${level.height}`;
}

describe("случайный лабиринт", () => {
  it("детерминирован сидом и всегда даёт допустимую карту", () => {
    const first = createRandomLabyrinthLevel(123456789);
    const second = createRandomLabyrinthLevel(123456789);
    const other = createRandomLabyrinthLevel(987654321);

    expect(first.rows).toEqual(second.rows);
    expect(first.water).toEqual(second.water);
    expect(first.biome).toBe(second.biome);
    expect(first.size).toBe(second.size);
    expect(first.complexity).toBe(second.complexity);
    expect(first.rows).not.toEqual(other.rows);

    expect(first.name).toBe("Лабиринт · сид 123456789");
    expect(first.note).toContain("123456789");
    expect(first.note).toContain(`${first.width}×${first.height}`);
    expect(first.author).toBe("");
    expect(ALLOWED_SIZES.has(sizeOf(first))).toBe(true);
    expect(first.rows).toHaveLength(first.height);
    expect(first.rows.every(row => row.length === first.width)).toBe(true);
    expect(first.water).toHaveLength(first.height);
    expect(first.rows.join("")).toContain("P");
    expect(first.rows.join("")).toContain("X");
  });

  it("явные размер, сложность и биом соблюдаются", () => {
    const cases = [
      { size: "48x32", complexity: "easy", biome: "forest" },
      { size: "64x40", complexity: "normal", biome: "caves" },
      { size: "80x40", complexity: "hard", biome: "sky" }
    ];

    for (const [index, options] of cases.entries()) {
      const seed = 1000 + index;
      const level = createRandomLabyrinthLevel(seed, options);
      const check = validateLevelRows(level.rows, level.water);

      expect(sizeOf(level), `сид ${seed}`).toBe(options.size);
      expect(level.complexity, `сид ${seed}`).toBe(options.complexity);
      expect(level.biome, `сид ${seed}`).toBe(options.biome);
      expect(level.rows, `сид ${seed}`).toHaveLength(level.height);
      expect(level.rows[0], `сид ${seed}`).toHaveLength(level.width);
      expect(level.note, `сид ${seed}`).toContain(`${level.width}×${level.height}`);
      expect(level.note, `сид ${seed}`).toContain(String(seed));
      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(
        isFinishReachable(level.rows, { jumpRise: 2, glide: false }).reachable,
        `сид ${seed}`
      ).toBe(true);
    }
  });

  it("в режиме «как повезёт» размеры и биомы варьируются по сидам", () => {
    const sizes = new Set();
    const biomes = new Set();
    const styles = new Set();
    const complexities = new Set();

    for (let seed = 1; seed <= 16; seed++) {
      const level = createRandomLabyrinthLevel(seed);
      const check = validateLevelRows(level.rows, level.water);

      expect(ALLOWED_SIZES.has(sizeOf(level)), `сид ${seed}`).toBe(true);
      expect(RANDOM_LABYRINTH_BIOMES, `сид ${seed}`).toContain(level.biome);
      expect(LABYRINTH_STYLES, `сид ${seed}`).toContain(level.style);
      expect(LABYRINTH_COMPLEXITIES, `сид ${seed}`).toContain(level.complexity);
      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(
        isFinishReachable(level.rows, { jumpRise: 2, glide: false }).reachable,
        `сид ${seed}`
      ).toBe(true);

      sizes.add(sizeOf(level));
      biomes.add(level.biome);
      styles.add(level.style);
      complexities.add(level.complexity);
    }

    expect(sizes.size).toBeGreaterThanOrEqual(2);
    expect(biomes.size).toBeGreaterThanOrEqual(2);
    expect(styles.size).toBeGreaterThanOrEqual(2);
    expect(complexities.size).toBeGreaterThanOrEqual(2);
  }, 30000);

  it("неверные опции откатываются к «как повезёт»", () => {
    const level = createRandomLabyrinthLevel(55, {
      size: "999x999",
      complexity: "superhard",
      biome: "lava"
    });

    expect(ALLOWED_SIZES.has(sizeOf(level))).toBe(true);
    expect(LABYRINTH_COMPLEXITIES).toContain(level.complexity);
    expect(RANDOM_LABYRINTH_BIOMES).toContain(level.biome);
    expect(validateLevelRows(level.rows, level.water).errors).toEqual([]);
  });

  it("выбирает допустимые способности для замков", () => {
    for (const seed of [1, 2, 3, 42, 777, 123456789]) {
      const level = createRandomLabyrinthLevel(seed);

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
