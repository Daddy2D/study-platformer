import { describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import {
  HERO_LIGHT_RADIUS,
  buildLightPreview
} from "../src/core/light-preview.js";

describe("предпросмотр света для редактора", () => {
  it("считает источники героя и факела с радиусами игры", () => {
    const rows = [
      "..................",
      ".P.......t........",
      "..................",
      ".................."
    ];
    const preview = buildLightPreview(rows);

    expect(preview.width).toBe(18);
    expect(preview.height).toBe(4);
    expect(preview.sources).toHaveLength(2);
    expect(preview.sources[0]).toMatchObject({
      kind: "hero",
      cellX: 1,
      cellY: 1,
      radius: HERO_LIGHT_RADIUS
    });
    expect(preview.sources[1]).toMatchObject({
      kind: "torch",
      cellX: 9,
      cellY: 1,
      radius: SETTINGS.torchLightRadius
    });
    expect(HERO_LIGHT_RADIUS).toBe(220);
  });

  it("яркость максимальна в источнике и убывает с расстоянием", () => {
    const rows = [
      "..................",
      ".P.......t........",
      "..................",
      ".................."
    ];
    const { brightness } = buildLightPreview(rows);

    expect(brightness[1][1]).toBeCloseTo(1, 5);
    expect(brightness[1][9]).toBeCloseTo(0.95, 5);
    expect(brightness[1][8]).toBeGreaterThan(brightness[1][7]);
    expect(brightness[1][7]).toBeGreaterThan(brightness[1][6]);
    expect(brightness[1][6]).toBeGreaterThan(0);
  });

  it("вдали от источников темно, а счётчики освещённых клеток согласованы", () => {
    const rows = [
      "..................",
      ".P.......t........",
      "..................",
      "..................",
      "..................",
      "..................",
      "..................",
      ".................."
    ];
    const preview = buildLightPreview(rows);

    expect(preview.brightness[7][17]).toBe(0);
    expect(preview.brightness[7][1]).toBe(0);
    expect(preview.litCells + preview.darkCells).toBe(18 * 8);
    expect(preview.litCells).toBeGreaterThan(0);
    expect(preview.darkCells).toBeGreaterThan(0);
    expect(preview.litRatio).toBeCloseTo(preview.litCells / (18 * 8), 6);
    expect(preview.brightness[1][1]).toBeGreaterThan(0.25);
  });

  it("карта без старта и факелов остаётся полностью тёмной", () => {
    const rows = ["....", "....", "....", "...."];
    const preview = buildLightPreview(rows);

    expect(preview.sources).toEqual([]);
    expect(preview.litCells).toBe(0);
    expect(preview.darkCells).toBe(16);
    expect(preview.litRatio).toBe(0);
  });

  it("учитывает несколько факелов и их перекрытие", () => {
    const rows = [
      "..............",
      ".t....t.......",
      "..............",
      ".............."
    ];
    const preview = buildLightPreview(rows);

    expect(preview.sources).toHaveLength(2);
    expect(preview.sources.every(source => source.kind === "torch")).toBe(true);
    expect(preview.brightness[1][3]).toBeGreaterThan(0.4);
    expect(preview.brightness[1][4]).toBeGreaterThan(0.4);
    expect(preview.brightness[1][3]).toBeCloseTo(
      preview.brightness[1][4],
      6
    );
  });
});
