import { describe, expect, it } from "vitest";
import {
  LEVELS,
  LEVEL_NAMES,
  LEVEL_BIOMES,
  LEVEL_BOSS_TYPES,
  LEVEL_META
} from "../src/data/levels/index.js";
import { TILE_CHARS, validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";
import { sanitizeSettingsOverrides } from "../src/core/settings.js";

// В классике нет способностей Большого мира: эти символы запрещены.
const FORBIDDEN = new Set(["A", "Y", "~", "*", "1", "2", "3", "4"]);

describe("реестр готовых уровней", () => {
  it("содержит восемь уровней с именем и биомом", () => {
    expect(LEVELS).toHaveLength(8);
    expect(LEVEL_NAMES).toHaveLength(8);
    expect(LEVEL_BIOMES).toHaveLength(8);
    expect(LEVEL_BOSS_TYPES).toHaveLength(8);
    expect(LEVEL_META).toHaveLength(8);

    for (const name of LEVEL_NAMES) {
      expect(typeof name).toBe("string");
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it("не повторяет имена", () => {
    expect(new Set(LEVEL_NAMES).size).toBe(LEVEL_NAMES.length);
  });

  it("использует только известные биомы", () => {
    for (const biome of LEVEL_BIOMES) {
      expect(["grass", "snow", "castle"]).toContain(biome);
    }
  });

  it("у каждого уровня есть строка «чем интересен»", () => {
    for (const [index, meta] of LEVEL_META.entries()) {
      expect(typeof meta.author, LEVEL_NAMES[index]).toBe("string");
      expect(meta.note.length, LEVEL_NAMES[index]).toBeGreaterThan(0);
    }
  });

  it("авторские настройки уровней проходят проверку значений", () => {
    for (const [index, meta] of LEVEL_META.entries()) {
      if (!meta.settings) {
        continue;
      }

      const clean = sanitizeSettingsOverrides(meta.settings);

      expect(clean, LEVEL_NAMES[index]).toEqual(meta.settings);
    }
  });

  it("держит одинаковую длину строк на каждом уровне", () => {
    for (const [index, rows] of LEVELS.entries()) {
      const width = rows[0].length;

      for (const row of rows) {
        expect(row.length, `уровень ${index + 1}`).toBe(width);
      }
    }
  });

  it("имеет ровно один старт и хотя бы один финиш", () => {
    for (const [index, rows] of LEVELS.entries()) {
      const map = rows.join("");

      expect(map.split("P").length - 1, `уровень ${index + 1}`).toBe(1);
      expect(map.split("X").length - 1, `уровень ${index + 1}`).toBeGreaterThan(0);
    }
  });

  it("не содержит символов вне формата и способностей Большого мира", () => {
    for (const [index, rows] of LEVELS.entries()) {
      for (const char of rows.join("")) {
        const known = char === "." || TILE_CHARS.has(char);
        expect(known, `уровень ${index + 1}: символ "${char}"`).toBe(true);
        expect(FORBIDDEN.has(char), `уровень ${index + 1}: запрещён "${char}"`).toBe(
          false
        );
      }
    }
  });

  it("уровни 1–8 — большие лабиринты 120×24 с ярусами", () => {
    for (const [index, rows] of LEVELS.entries()) {
      expect(rows, `уровень ${index + 1}`).toHaveLength(24);
      expect(rows[0].length, `уровень ${index + 1}`).toBe(120);

      const tops = new Set();
      rows.forEach((row, y) => {
        [...row].forEach((char, x) => {
          if (!"GOMV".includes(char)) return;
          const above = y > 0 ? rows[y - 1][x] : ".";
          if (above !== "G") tops.add(y);
        });
      });
      const heights = [...tops];
      expect(heights.length, `уровень ${index + 1}`).toBeGreaterThanOrEqual(3);
      expect(Math.max(...heights), `уровень ${index + 1}`).toBeGreaterThanOrEqual(20);
      expect(Math.min(...heights), `уровень ${index + 1}`).toBeLessThanOrEqual(14);

      const map = rows.join("");
      const coins = map.split("C").length - 1;
      const checkpoints = map.split("F").length - 1;
      const enemies = [...map].filter(char => "ET^%".includes(char)).length;

      expect(coins, `уровень ${index + 1}`).toBeGreaterThanOrEqual(30);
      expect(coins, `уровень ${index + 1}`).toBeLessThanOrEqual(60);
      expect(checkpoints, `уровень ${index + 1}`).toBeGreaterThanOrEqual(3);
      expect(checkpoints, `уровень ${index + 1}`).toBeLessThanOrEqual(5);
      expect(enemies, `уровень ${index + 1}`).toBeGreaterThanOrEqual(6);
      expect(enemies, `уровень ${index + 1}`).toBeLessThanOrEqual(12);
    }
  });

  it("финиш достижим без способностей Большого мира", () => {
    for (const [index, rows] of LEVELS.entries()) {
      expect(
        isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable,
        LEVEL_NAMES[index]
      ).toBe(true);
    }
  });

  it("проходит проверку без ошибок и предупреждений", () => {
    for (const [index, rows] of LEVELS.entries()) {
      const result = validateLevelRows(rows);

      expect(result.errors, LEVEL_NAMES[index]).toEqual([]);
      expect(result.warnings, LEVEL_NAMES[index]).toEqual([]);
    }
  });
});
