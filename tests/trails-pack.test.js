import { beforeEach, describe, expect, it, vi } from "vitest";
import pack from "../src/data/trails-pack.json";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";
import { RANDOM_LABYRINTH_BIOMES } from "../src/game/random-labyrinth.js";

const memory = new Map();

globalThis.localStorage = {
  getItem: key => (memory.has(key) ? memory.get(key) : null),
  setItem: (key, value) => {
    memory.set(key, String(value));
  },
  removeItem: key => {
    memory.delete(key);
  }
};

beforeEach(() => {
  memory.clear();
  vi.resetModules();
});

describe("пак «Затерянные тропы»", () => {
  it("это пак из пяти лабиринтов 64×40 с разными биомами", () => {
    expect(pack.type).toBe("pack");
    expect(pack.name).toBe("Затерянные тропы");
    expect(pack.levels).toHaveLength(5);

    const names = pack.levels.map(level => level.name);
    const biomes = pack.levels.map(level => level.biome);

    expect(new Set(names).size).toBe(5);
    expect(new Set(biomes).size).toBe(5);
    expect(pack.levels.map(level => level.order)).toEqual([0, 1, 2, 3, 4]);

    for (const [index, level] of pack.levels.entries()) {
      expect(level.rows, level.name).toHaveLength(40);
      expect(level.rows.every(row => row.length === 64), level.name).toBe(true);
      expect(level.water, level.name).toHaveLength(40);
      expect(level.water.every(row => row.length === 64), level.name).toBe(true);
      expect(RANDOM_LABYRINTH_BIOMES, level.name).toContain(level.biome);
      expect(level.note.length, level.name).toBeGreaterThan(8);
      expect(level.note, level.name).toContain("сид");
      expect(typeof level.abilities, level.name).toBe("object");
      expect(Object.keys(level.abilities).sort(), level.name).toEqual([
        "glide",
        "hook",
        "push",
        "swim"
      ]);
      expect(index).toBeGreaterThanOrEqual(0);
    }
  });

  it("каждый лабиринт валиден, проходим и содержит замки способностей", () => {
    let gates = 0;

    for (const level of pack.levels) {
      const check = validateLevelRows(level.rows, level.water);

      expect(check.errors, level.name).toEqual([]);
      expect(check.warnings, level.name).toEqual([]);
      expect(
        isFinishReachable(level.rows, { jumpRise: 2, glide: false }).reachable,
        level.name
      ).toBe(true);

      const flat = level.rows.join("");

      expect(flat, level.name).toContain("P");
      expect(flat, level.name).toContain("X");
      expect(flat, level.name).toContain("F");

      for (const ability of ["push", "swim", "hook", "glide"]) {
        if (level.abilities[ability] === false) {
          gates++;
        }
      }
    }

    expect(gates).toBeGreaterThan(0);
  });

  it("устанавливается в «Мои уровни» один раз и сохраняет воду и способности", async () => {
    const storage = await import("../src/core/storage.js");
    const trails = await import("../src/game/trails-pack.js");

    expect(trails.installTrailsPack()).toBe(5);

    const levels = storage.getCustomLevels();

    expect(levels).toHaveLength(5);
    expect(levels[0].pack).toBe("Затерянные тропы");
    expect(levels[0].imported).toBe(true);
    expect(levels[0].water).toHaveLength(40);
    expect(levels[0].abilities).toEqual(pack.levels[0].abilities);

    expect(trails.installTrailsPack()).toBe(0);
    expect(storage.getCustomLevels()).toHaveLength(5);
  });
});
