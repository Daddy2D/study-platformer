import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { SKIN_COLORS, SKIN_SIZE } from "../src/core/skins.js";
import {
  SKIN_CODE_COLORS,
  SKIN_CODE_EXAMPLES,
  SKIN_WORKER_SOURCE
} from "../src/core/skin-code.js";

function run(code) {
  let result = null;
  const context = {
    self: {
      postMessage(message) {
        result = message;
      }
    }
  };
  vm.createContext(context);
  vm.runInContext(SKIN_WORKER_SOURCE, context);
  context.self.onmessage({ data: { code, colors: SKIN_CODE_COLORS } });
  return result;
}

describe("код-режим скинов", () => {
  it("цветные константы совпадают с палитрой", () => {
    expect(Object.keys(SKIN_CODE_COLORS)).toHaveLength(SKIN_COLORS.length);
    for (const color of SKIN_COLORS) {
      expect(SKIN_CODE_COLORS[color.constant]).toBe(color.key);
    }
  });

  it("pixel, rect, fill, circle и line рисуют на сетке 16×16", () => {
    const result = run(`
      fill(БЕЛЫЙ);
      rect(0, 0, 2, 2, КРАСНЫЙ);
      pixel(15, 15, СИНИЙ);
      circle(8, 8, 1, ЗОЛОТО);
      line(0, 15, 2, 15, ЗЕЛЁНЫЙ);
    `);

    expect(result.ok).toBe(true);
    expect(result.rows).toHaveLength(SKIN_SIZE);
    expect(result.rows[0].startsWith("rr")).toBe(true);
    expect(result.rows[0].slice(2)).toBe("w".repeat(SKIN_SIZE - 2));
    expect(result.rows[15][15]).toBe("b");
    expect(result.rows[8][8]).toBe("y");
    expect(result.rows[15].slice(0, 3)).toBe("e".repeat(3));
  });

  it("поддерживает переменные, циклы и условия — это настоящий JS", () => {
    const result = run(`
      for (let i = 0; i < 16; i++) {
        pixel(i, i, i % 2 === 0 ? СИНИЙ : БЕЛЫЙ);
      }
    `);

    expect(result.ok).toBe(true);
    for (let i = 0; i < SKIN_SIZE; i++) {
      expect(result.rows[i][i]).toBe(i % 2 === 0 ? "b" : "w");
    }
  });

  it("координаты за пределами сетки игнорируются, а не ломают программу", () => {
    const result = run("rect(-5, -5, 100, 100, ЗЕЛЁНЫЙ); pixel(99, 99, КРАСНЫЙ);");
    expect(result.ok).toBe(true);
    expect(result.rows.every(row => row === "e".repeat(SKIN_SIZE))).toBe(true);
  });

  it("неизвестный цвет даёт понятную ошибку", () => {
    const result = run('pixel(0, 0, "#123456");');
    expect(result.ok).toBe(false);
    expect(result.error).toContain("Неизвестный цвет");
  });

  it("синтаксическая ошибка возвращается как ошибка, а не роняет страницу", () => {
    const result = run("rect(0, 0, 2, 2, ");
    expect(result.ok).toBe(false);
    expect(typeof result.error).toBe("string");
    expect(result.error.length).toBeGreaterThan(3);
  });

  it("все примеры кода запускаются и дают непустой рисунок", () => {
    expect(SKIN_CODE_EXAMPLES.length).toBeGreaterThanOrEqual(3);

    for (const example of SKIN_CODE_EXAMPLES) {
      const result = run(example.code);
      expect(result.ok, `${example.id}: ${result.error}`).toBe(true);
      expect(result.rows).toHaveLength(SKIN_SIZE);
      expect(result.rows.join("").replaceAll(".", "").length, example.id).toBeGreaterThan(12);
    }
  });
});
