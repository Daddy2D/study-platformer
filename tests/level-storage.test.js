import { describe, expect, it } from "vitest";
import {
  MAX_LEVEL_WIDTH,
  deleteCustomLevel,
  deleteCustomResult,
  getCustomLevel,
  getCustomLevels,
  getCustomResults,
  getVisibleCustomLevels,
  normalizeLevelRows,
  sanitizeLevel,
  saveCustomLevel,
  saveCustomResult
} from "../src/core/storage.js";

// В Node нет localStorage: подменяем на хранилище в памяти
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

const GOOD_ROWS = [
  "........",
  "..P.....",
  "....X...",
  "........"
];

describe("normalizeLevelRows", () => {
  it("дополняет короткие строки точками", () => {
    const rows = normalizeLevelRows(["........", "...", "....X...", "........"]);

    expect(rows).toEqual([
      "........",
      "........",
      "....X...",
      "........"
    ]);
  });

  it("отклоняет карту шире допустимой", () => {
    const long = ".".repeat(MAX_LEVEL_WIDTH + 10);

    expect(normalizeLevelRows([long, long, long, long])).toBeNull();
  });

  it("отклоняет карту ниже четырёх строк", () => {
    expect(normalizeLevelRows(["........", "..P.....", "....X..."])).toBeNull();
  });

  it("отклоняет карту уже восьми клеток", () => {
    expect(
      normalizeLevelRows([".....", "..P..", "....X", "....."])
    ).toBeNull();
  });

  it("отклоняет не строки и не массивы", () => {
    expect(normalizeLevelRows(["........", null, "....X...", "........"])).toBeNull();
    expect(normalizeLevelRows("........")).toBeNull();
  });

  it("возвращает копию строк, а не исходный массив", () => {
    const source = GOOD_ROWS.slice();
    const rows = normalizeLevelRows(source);

    expect(rows).toEqual(GOOD_ROWS);
    expect(rows).not.toBe(source);
  });
});

describe("sanitizeLevel", () => {
  it("оставляет только известные поля и обрезает имя", () => {
    const name = "Очень длинное название уровня, которое не помещается";

    const level = sanitizeLevel({
      name: name,
      rows: GOOD_ROWS,
      biome: "snow",
      author: "Влад",
      note: "секрет",
      history: "мусор"
    });

    expect(level.name).toBe(name.slice(0, 40));
    expect(level.rows).toEqual(GOOD_ROWS);
    expect(level.biome).toBe("snow");
    expect(level.author).toBe("Влад");
    expect(level.note).toBe("секрет");
    expect(level).not.toHaveProperty("history");
  });

  it("подставляет обычное имя и биом", () => {
    const level = sanitizeLevel({ name: "   ", rows: GOOD_ROWS, biome: "unknown" });

    expect(level.name).toBe("Мой уровень");
    expect(level.biome).toBe("grass");
  });

  it("выдаёт id, если его нет", () => {
    const level = sanitizeLevel({ rows: GOOD_ROWS });

    expect(level.id).toMatch(/^lvl_\d+_[a-z0-9]+$/);
  });

  it("сохраняет существующий id", () => {
    const level = sanitizeLevel({ id: "lvl_1_abc", rows: GOOD_ROWS });

    expect(level.id).toBe("lvl_1_abc");
  });

  it("сохраняет автора и описание", () => {
    const level = sanitizeLevel({
      rows: GOOD_ROWS,
      author: "Влад",
      note: "три прыжка и батут"
    });

    expect(level.author).toBe("Влад");
    expect(level.note).toBe("три прыжка и батут");
  });

  it("подставляет пустые строки старым уровням без автора", () => {
    const level = sanitizeLevel({ rows: GOOD_ROWS });

    expect(level.author).toBe("");
    expect(level.note).toBe("");
    expect(level.pack).toBe("");
  });

  it("сохраняет название пака", () => {
    const level = sanitizeLevel({ rows: GOOD_ROWS, pack: "  Работы детей  " });

    expect(level.pack).toBe("Работы детей");
  });

  it("сохраняет флаги способностей и включает все старым уровням", () => {
    expect(
      sanitizeLevel({
        rows: GOOD_ROWS,
        abilities: { push: false, hook: false }
      }).abilities
    ).toEqual({ push: false, swim: true, hook: false, glide: true });
    expect(sanitizeLevel({ rows: GOOD_ROWS }).abilities).toEqual({
      push: true,
      swim: true,
      hook: true,
      glide: true
    });
  });

  it("скрывает уровни пака «Испытания» из списка, не удаляя их", () => {
    const hidden = saveCustomLevel({
      name: "Испытание скрытое",
      rows: GOOD_ROWS,
      pack: "Испытания",
      imported: true
    });
    const visible = saveCustomLevel({
      name: "Свой видимый",
      rows: GOOD_ROWS
    });

    expect(getCustomLevels().some(level => level.id === hidden.id)).toBe(true);
    expect(getVisibleCustomLevels().some(level => level.id === hidden.id)).toBe(false);
    expect(getVisibleCustomLevels().some(level => level.id === visible.id)).toBe(true);

    deleteCustomLevel(hidden.id);
    deleteCustomLevel(visible.id);
  });

  it("сохраняет слой воды и мигрирует старый ~ из rows", () => {
    const water = ["~.......", "........", "........", "........"];
    const level = sanitizeLevel({ rows: GOOD_ROWS, water });

    expect(level.water).toEqual(water);

    const legacy = sanitizeLevel({
      rows: ["........", ".P~.....", "GGGGGGGG", "GGGGGGGG"]
    });

    expect(legacy.rows[1]).toBe(".P......");
    expect(legacy.water[1]).toBe("..~.....");
  });

  it("возвращает null для карты неверного формата", () => {
    expect(sanitizeLevel(null)).toBeNull();
    expect(sanitizeLevel({ rows: [".....", "..P..", "....X", "....."] })).toBeNull();
  });
});

describe("сохранение своего уровня", () => {
  it("сохраняет автора, описание и пак", () => {
    const saved = saveCustomLevel({
      name: "  Тест  ",
      rows: GOOD_ROWS,
      biome: "snow",
      author: "  Влад  ",
      note: "  батут  ",
      pack: "  Работы детей  "
    });

    expect(saved.author).toBe("Влад");
    expect(saved.note).toBe("батут");
    expect(saved.pack).toBe("Работы детей");
    expect(saved.name).toBe("Тест");

    const restored = getCustomLevel(saved.id);

    expect(restored).not.toBeNull();
    expect(restored.author).toBe("Влад");
    expect(restored.note).toBe("батут");
    expect(restored.pack).toBe("Работы детей");
  });
});

describe("результаты своих уровней", () => {
  it("запоминает прохождение и лучшее время", () => {
    saveCustomResult("lvl_1", { frames: 2000 });
    saveCustomResult("lvl_1", { frames: 1500 });
    saveCustomResult("lvl_1", { frames: 1700 });

    expect(getCustomResults().lvl_1.bestTimeFrames).toBe(1500);
    expect(getCustomResults().lvl_1.completed).toBe(true);
  });

  it("не превращает пустое время в ноль", () => {
    saveCustomResult("lvl_null", { frames: null });

    expect(getCustomResults().lvl_null.bestTimeFrames).toBeNull();
  });

  it("запоминает победу над боссом", () => {
    saveCustomResult("lvl_boss", { frames: 900, bossDefeated: true });
    saveCustomResult("lvl_boss", { frames: 800 });

    expect(getCustomResults().lvl_boss.bossDefeated).toBe(true);
  });

  it("сбрасывает результат, если карта изменилась", () => {
    const saved = saveCustomLevel({ name: "Тест", rows: GOOD_ROWS });

    saveCustomResult(saved.id, { frames: 900 });

    const changed = GOOD_ROWS.slice();
    changed[1] = ".P.C....X.";

    saveCustomLevel({ id: saved.id, name: "Тест", rows: changed });

    expect(getCustomResults()[saved.id]).toBeUndefined();
  });

  it("не сбрасывает результат, если карта та же", () => {
    const saved = saveCustomLevel({ name: "Тест", rows: GOOD_ROWS });

    saveCustomResult(saved.id, { frames: 900 });
    saveCustomLevel({ id: saved.id, name: "Тест", rows: GOOD_ROWS });

    expect(getCustomResults()[saved.id]).toBeDefined();
  });

  it("сохраняет воду и сбрасывает результат при изменении только воды", () => {
    const water = ["~.......", "........", "........", "........"];
    const saved = saveCustomLevel({ name: "Тест", rows: GOOD_ROWS, water });

    expect(getCustomLevel(saved.id).water).toEqual(water);

    saveCustomResult(saved.id, { frames: 900 });

    const changedWater = ["~.......", "~.......", "........", "........"];
    const updated = saveCustomLevel({
      id: saved.id,
      name: "Тест",
      rows: GOOD_ROWS,
      water: changedWater
    });

    expect(updated.water).toEqual(changedWater);
    expect(getCustomResults()[saved.id]).toBeUndefined();
  });

  it("удаляет результат вместе с уровнем", () => {
    const saved = saveCustomLevel({ name: "Тест", rows: GOOD_ROWS });

    saveCustomResult(saved.id, { frames: 900 });
    expect(getCustomResults()[saved.id]).toBeDefined();

    deleteCustomLevel(saved.id);

    expect(getCustomResults()[saved.id]).toBeUndefined();
  });

  it("умеет удалить результат отдельно", () => {
    saveCustomResult("lvl_2", { frames: 100 });
    deleteCustomResult("lvl_2");

    expect(getCustomResults().lvl_2).toBeUndefined();
  });
});
