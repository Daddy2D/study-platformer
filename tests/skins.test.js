import { beforeEach, describe, expect, it } from "vitest";
import {
  ACTIVE_SKIN_STORAGE_KEY,
  ORIGINAL_SKIN_ID,
  SKIN_COLORS,
  SKIN_COLOR_BY_KEY,
  SKIN_SIZE,
  SKIN_STORAGE_KEY,
  SKIN_TEMPLATES,
  SKIN_TEMPLATE_ROWS,
  createEmptySkin,
  createSkinFromTemplate,
  deleteSkin,
  getActiveSkin,
  getActiveSkinId,
  getSkin,
  getSkins,
  normalizeSkin,
  saveSkin,
  setActiveSkinId
} from "../src/core/skins.js";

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
});

describe("палитра и шаблоны скинов", () => {
  it("палитра из 12 цветов с уникальными ключами и константами", () => {
    expect(SKIN_COLORS).toHaveLength(12);
    expect(new Set(SKIN_COLORS.map(color => color.key)).size).toBe(12);
    expect(new Set(SKIN_COLORS.map(color => color.constant)).size).toBe(12);
    for (const color of SKIN_COLORS) {
      expect(color.hex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(SKIN_COLOR_BY_KEY[color.key].hex).toBe(color.hex);
    }
  });

  it("все шаблоны — сетка 16×16 только из палитры и пустых клеток", () => {
    expect(SKIN_SIZE).toBe(16);

    for (const template of SKIN_TEMPLATES) {
      const rows = SKIN_TEMPLATE_ROWS[template.id];
      expect(rows, template.id).toHaveLength(SKIN_SIZE);

      for (const row of rows) {
        expect(row, template.id).toHaveLength(SKIN_SIZE);
        for (const char of row) {
          expect(char === "." || Boolean(SKIN_COLOR_BY_KEY[char]), `${template.id}: ${char}`).toBe(true);
        }
      }
    }
  });

  it("непустые шаблоны действительно что-то рисуют", () => {
    for (const template of SKIN_TEMPLATES) {
      if (template.id === "empty") continue;
      const rows = SKIN_TEMPLATE_ROWS[template.id];
      expect(rows.join("").replaceAll(".", "").length, template.id).toBeGreaterThan(20);
    }
  });
});

describe("нормализация скина", () => {
  it("пустой скин — 16 строк по 16 точек", () => {
    const skin = createEmptySkin("Мой герой");

    expect(skin.pixels).toHaveLength(SKIN_SIZE);
    expect(skin.pixels.every(row => row === ".".repeat(SKIN_SIZE))).toBe(true);
    expect(skin.mode).toBe("paint");
    expect(skin.code).toBe("");
    expect(skin.id).toMatch(/^skin_/);
  });

  it("чинит строки, мусор и неизвестные цвета", () => {
    const skin = normalizeSkin({
      name: "  Кто-то  ",
      pixels: ["b?x", "b"],
      mode: "code",
      code: "pixel(0, 0, СИНИЙ)"
    });

    expect(skin.name).toBe("Кто-то");
    expect(skin.mode).toBe("code");
    expect(skin.code).toBe("pixel(0, 0, СИНИЙ)");
    expect(skin.pixels).toHaveLength(SKIN_SIZE);
    expect(skin.pixels[0]).toBe("b" + ".".repeat(SKIN_SIZE - 1));
    expect(skin.pixels[1].startsWith("b")).toBe(true);
  });

  it("шаблон копируется и не мутирует исходник", () => {
    const skin = createSkinFromTemplate("robot");
    expect(skin.pixels).toEqual(SKIN_TEMPLATE_ROWS.robot);
    expect(skin.pixels).not.toBe(SKIN_TEMPLATE_ROWS.robot);
  });
});

describe("хранилище скинов", () => {
  it("сохраняет, обновляет и читает свои скины", () => {
    const first = saveSkin({ name: "Первый", pixels: SKIN_TEMPLATE_ROWS.hero });
    expect(first.id).toMatch(/^skin_/);
    expect(getSkins()).toHaveLength(1);
    expect(getSkin(first.id).name).toBe("Первый");

    const updated = saveSkin({ ...first, name: "Обновлённый" });
    expect(updated.id).toBe(first.id);
    expect(getSkins()).toHaveLength(1);
    expect(getSkin(first.id).name).toBe("Обновлённый");
    expect(JSON.parse(memory.get(SKIN_STORAGE_KEY))).toHaveLength(1);
  });

  it("оригинальный герой — активный по умолчанию и после сброса", () => {
    expect(getActiveSkinId()).toBe(ORIGINAL_SKIN_ID);
    expect(getActiveSkin()).toBeNull();

    const saved = saveSkin({ name: "Мой", pixels: SKIN_TEMPLATE_ROWS.cat });
    expect(setActiveSkinId(saved.id)).toBe(true);
    expect(getActiveSkinId()).toBe(saved.id);
    expect(getActiveSkin().name).toBe("Мой");
    expect(memory.get(ACTIVE_SKIN_STORAGE_KEY)).toBe(JSON.stringify(saved.id));

    expect(setActiveSkinId("skin_нет_такого")).toBe(false);
    expect(getActiveSkinId()).toBe(ORIGINAL_SKIN_ID);

    setActiveSkinId(saved.id);
    expect(setActiveSkinId(ORIGINAL_SKIN_ID)).toBe(true);
    expect(getActiveSkinId()).toBe(ORIGINAL_SKIN_ID);
    expect(getActiveSkin()).toBeNull();
  });

  it("удаление активного скина возвращает оригинального героя", () => {
    const saved = saveSkin({ name: "Удали меня", pixels: SKIN_TEMPLATE_ROWS.robot });
    setActiveSkinId(saved.id);

    expect(deleteSkin(saved.id)).toBe(true);
    expect(getSkins()).toHaveLength(0);
    expect(getActiveSkinId()).toBe(ORIGINAL_SKIN_ID);
    expect(getActiveSkin()).toBeNull();
  });

  it("битые данные в localStorage не ломают игру", () => {
    memory.set(SKIN_STORAGE_KEY, "{не json");
    expect(getSkins()).toEqual([]);
    expect(getActiveSkin()).toBeNull();

    memory.set(SKIN_STORAGE_KEY, JSON.stringify([{ name: "Старый", pixels: ["b"] }]));
    expect(getSkins()).toHaveLength(1);
    expect(getSkins()[0].pixels).toHaveLength(SKIN_SIZE);
    expect(getSkins()[0].pixels[0]).toHaveLength(SKIN_SIZE);
  });
});
