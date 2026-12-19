import { describe, expect, it } from "vitest";
import {
  ROUTE_CHECKPOINT_GAP,
  analyzeLevelDesign,
  planRouteAssist
} from "../src/core/design-assistant.js";

function flatLevel(width = 40, height = 8) {
  const rows = Array.from({ length: height }, () =>
    new Array(width).fill(".")
  );

  for (let x = 0; x < width; x++) {
    rows[height - 2][x] = "G";
    rows[height - 1][x] = "G";
  }

  rows[height - 3][2] = "P";
  rows[height - 3][width - 3] = "X";
  return rows.map(row => row.join(""));
}

function setCell(rows, x, y, char) {
  const next = rows.map(row => row.split(""));
  next[y][x] = char;
  return next.map(row => row.join(""));
}

describe("помощник проектировщика", () => {
  it("находит длинный путь без чекпоинта и предлагает расставить F", () => {
    const rows = flatLevel(120);
    const info = analyzeLevelDesign(rows);

    expect(info.reachable).toBe(true);
    expect(info.routeLength).toBeGreaterThan(100);
    expect(
      info.warnings.some(warning => warning.includes("длинный путь без чекпоинта"))
    ).toBe(true);

    const plan = planRouteAssist(rows, {
      checkpoints: true,
      torches: false
    });

    expect(plan.checkpoints.length).toBeGreaterThanOrEqual(2);

    let updated = rows;

    for (const cell of plan.checkpoints) {
      expect(rows[cell.y][cell.x]).toBe(".");
      expect(rows[cell.y + 1][cell.x]).toBe("G");
      updated = setCell(updated, cell.x, cell.y, "F");
    }

    const after = analyzeLevelDesign(updated);
    expect(
      after.maxCheckpointGap,
      `максимальный разрыв ${after.maxCheckpointGap} > ${ROUTE_CHECKPOINT_GAP}`
    ).toBeLessThanOrEqual(ROUTE_CHECKPOINT_GAP);
    expect(
      after.warnings.some(warning => warning.includes("длинный путь без чекпоинта"))
    ).toBe(false);
  });

  it("не ругает короткий путь и равномерные чекпоинты", () => {
    const short = flatLevel(24);
    expect(
      analyzeLevelDesign(short).warnings.some(warning =>
        warning.includes("длинный путь без чекпоинта")
      )
    ).toBe(false);

    let spaced = flatLevel(120);
    spaced = setCell(spaced, 40, 5, "F");
    spaced = setCell(spaced, 80, 5, "F");

    expect(
      analyzeLevelDesign(spaced).warnings.some(warning =>
        warning.includes("длинный путь без чекпоинта")
      )
    ).toBe(false);
    expect(
      planRouteAssist(spaced, { checkpoints: true, torches: false }).checkpoints
    ).toEqual([]);
  });

  it("в тёмном уровне предупреждает о висящем факеле и отсутствии света у F/X", () => {
    let rows = flatLevel(40);
    rows = setCell(rows, 15, 5, "F");
    rows = setCell(rows, 10, 1, "t");
    rows = setCell(rows, 4, 5, "t");

    const info = analyzeLevelDesign(rows, { dark: true });

    expect(
      info.warnings.some(warning => warning.includes("факел без опоры"))
    ).toBe(true);
    expect(
      info.warnings.some(warning => warning.includes("без факела рядом"))
    ).toBe(true);
    expect(info.warnings.join(" ")).toContain("чекпоинт (15, 5)");
    expect(info.warnings.join(" ")).toContain("финиш (37, 5)");
  });

  it("расставляет факелы по маршруту в тёмном уровне", () => {
    let rows = flatLevel(40);
    rows = setCell(rows, 15, 5, "F");

    const plan = planRouteAssist(rows, {
      dark: true,
      checkpoints: false,
      torches: true
    });

    expect(plan.torches.length).toBeGreaterThanOrEqual(2);

    let updated = rows;

    for (const torch of plan.torches) {
      expect(rows[torch.y][torch.x]).toBe(".");
      expect(rows[torch.y + 1][torch.x]).toBe("G");
      updated = setCell(updated, torch.x, torch.y, "t");
    }

    const info = analyzeLevelDesign(updated, { dark: true });
    expect(
      info.warnings.some(warning => warning.includes("без факела рядом"))
    ).toBe(false);
    expect(
      info.warnings.some(warning => warning.includes("факел без опоры"))
    ).toBe(false);
  });

  it("находит тупиковую площадку без награды, но молчит при монете рядом", () => {
    const rows = [
      "....................",
      "....................",
      "....................",
      "...GG...............",
      "....................",
      ".P................X.",
      "GGGGGGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGGGGGG"
    ];
    const info = analyzeLevelDesign(rows);

    expect(
      info.warnings.some(warning => warning.includes("тупик без награды"))
    ).toBe(true);

    const withCoin = setCell(rows, 3, 2, "C");
    const withReward = analyzeLevelDesign(withCoin);

    expect(
      withReward.warnings.some(warning => warning.includes("тупик без награды"))
    ).toBe(false);
  });
});
