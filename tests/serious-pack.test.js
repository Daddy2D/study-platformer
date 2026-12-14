import { describe, expect, it } from "vitest";
import pack from "../src/data/serious-pack.json";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

describe("пак «Серьёзные»", () => {
  it("это пак с пилотным уровнем", () => {
    expect(pack.type).toBe("pack");
    expect(pack.name).toBe("Серьёзные");
    expect(pack.levels).toHaveLength(1);
    expect(pack.levels[0].name).toBe("Долина мостов");
  });

  it("уровень 72×16, с чекпоинтами и описанием", () => {
    const level = pack.levels[0];
    const sizes = [...new Set(level.rows.map(row => row.length))];

    expect(sizes).toEqual([72]);
    expect(level.rows).toHaveLength(16);
    expect(level.rows.join("")).toMatch(/P/);
    expect(level.rows.join("")).toMatch(/X/);
    expect((level.rows.join("").match(/F/g) || []).length).toBeGreaterThanOrEqual(3);
    expect(level.note.length).toBeGreaterThan(0);
    expect(level.biome).toBe("grass");
  });

  it("чекпоинты стоят на постаментах, чтобы враги не достали", () => {
    const rows = pack.levels[0].rows;
    const checkpoints = [];

    rows.forEach((row, y) => {
      [...row].forEach((char, x) => {
        if (char === "F") {
          checkpoints.push({ x, y });
        }
      });
    });

    expect(checkpoints.length).toBeGreaterThanOrEqual(3);

    for (const checkpoint of checkpoints) {
      expect(rows[checkpoint.y + 1][checkpoint.x]).toBe("G");
    }
  });

  it("главная яма перекрыта плотом из трёх движущихся клеток", () => {
    const rows = pack.levels[0].rows;

    expect(rows.some(row => row.includes("MMM"))).toBe(true);
  });

  it("уровень валиден и финиш достижим", () => {
    const level = pack.levels[0];
    const check = validateLevelRows(level.rows);

    expect(check.errors).toEqual([]);
    expect(isFinishReachable(level.rows).reachable).toBe(true);
  });
});
