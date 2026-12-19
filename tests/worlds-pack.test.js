import { describe, expect, it } from "vitest";
import pack from "../src/data/worlds-pack.json";
import { getLevelData, getLevelRows } from "../src/data/world-rows.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

const FOREST_IDS = [
  "forest-1",
  "forest-2",
  "forest-3",
  "forest-4",
  "forest-secret"
];
const CAVES_IDS = [
  "caves-1",
  "caves-2",
  "caves-3",
  "caves-4",
  "caves-secret"
];
const SNOW_IDS = [
  "snow-1",
  "snow-2",
  "snow-3",
  "snow-4",
  "snow-secret"
];
const SKY_IDS = [
  "sky-1",
  "sky-2",
  "sky-3",
  "sky-4",
  "sky-secret"
];
const CASTLE_IDS = [
  "castle-1",
  "castle-2",
  "castle-3",
  "castle-4",
  "castle-secret"
];
const STORM_IDS = [
  "storm-1",
  "storm-2",
  "storm-3",
  "storm-4",
  "storm-secret"
];
const LEVEL_IDS = [
  ...FOREST_IDS,
  ...CAVES_IDS,
  ...SNOW_IDS,
  ...SKY_IDS,
  ...CASTLE_IDS,
  ...STORM_IDS
];

function levelRows(id) {
  return pack.levels[id].rows;
}

function levelWater(id) {
  return pack.levels[id].water;
}

function count(rows, char) {
  return rows.join("").split(char).length - 1;
}

function positions(rows, char) {
  const found = [];

  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === char) {
        found.push({ x, y });
      }
    });
  });

  return found;
}

function supportTops(rows) {
  const topRows = new Set();
  const platforms = new Set(["G", "O", "M", "V"]);

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (!platforms.has(rows[y][x])) {
        continue;
      }

      const above = y > 0 ? rows[y - 1][x] : ".";

      if (above !== "G") {
        topRows.add(y);
      }
    }
  }

  return topRows;
}

describe("пак миров: лес и пещеры", () => {
  it("содержит тридцать уровней с картой и слоем воды", () => {
    expect(LEVEL_IDS).toHaveLength(30);
    expect(Object.keys(pack.levels)).toEqual(LEVEL_IDS);
    expect(Object.keys(pack.levels).slice(0, 5)).toEqual(FOREST_IDS);
    expect(Object.keys(pack.levels).slice(10, 15)).toEqual(SNOW_IDS);
    expect(Object.keys(pack.levels).slice(15, 20)).toEqual(SKY_IDS);
    expect(Object.keys(pack.levels).slice(20, 25)).toEqual(CASTLE_IDS);
    expect(Object.keys(pack.levels).slice(25)).toEqual(STORM_IDS);
    expect(pack.version).toBe(1);

    for (const id of LEVEL_IDS) {
      const entry = pack.levels[id];

      expect(Array.isArray(entry.rows), id).toBe(true);
      expect(Array.isArray(entry.water), id).toBe(true);
    }
  });

  it("карты и слои воды прямоугольные, все карты 120×24", () => {
    for (const id of LEVEL_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);
      const width = rows[0].length;

      expect(rows.every(row => row.length === width), id).toBe(true);
      expect(width, id).toBe(120);
      expect(rows.length, id).toBe(24);

      expect(water, id).toHaveLength(rows.length);
      expect(water.every(row => row.length === width), id).toBe(true);
      expect(/^[.~]+$/.test(water.join("")), id).toBe(true);
      expect(count(rows, "~"), `${id}: легаси-вода в rows`).toBe(0);
    }

    for (const id of FOREST_IDS) {
      expect(count(levelWater(id), "~"), id).toBe(0);
    }
  });

  it("карты валидны и финиш достижим", () => {
    for (const id of LEVEL_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);

      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(isFinishReachable(rows).reachable, id).toBe(true);
    }
  });

  it("лес и пещеры — многоярусные лабиринты 120×24", () => {
    for (const id of [...FOREST_IDS, ...CAVES_IDS]) {
      const rows = levelRows(id);
      const tops = supportTops(rows);

      expect(rows, id).toHaveLength(24);
      expect(rows[0].length, id).toBe(120);
      expect(tops.size, id).toBeGreaterThanOrEqual(3);
      expect(Math.max(...tops), id).toBeGreaterThanOrEqual(20);
      expect(
        count(rows, "H") + count(rows, "V") + count(rows, "M"),
        id
      ).toBeGreaterThanOrEqual(4);
      expect(
        isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable,
        id
      ).toBe(true);
    }
  });

  it("контракт уровня лес соблюдён", () => {
    const first = levelRows("forest-1");
    const second = levelRows("forest-2");
    const third = levelRows("forest-3");
    const fourth = levelRows("forest-4");
    const secret = levelRows("forest-secret");

    expect(count(first, "Y")).toBe(0);
    expect(count(first, "U")).toBeGreaterThanOrEqual(1);
    expect(count(first, "I")).toBeGreaterThanOrEqual(1);

    expect(count(second, "1")).toBe(1);
    expect(count(second, "Y")).toBeGreaterThanOrEqual(3);

    expect(count(third, "*")).toBe(1);
    expect(count(third, "Q")).toBeGreaterThanOrEqual(1);
    expect(count(third, "J")).toBeGreaterThanOrEqual(1);

    expect(count(fourth, "Z")).toBe(1);
    expect(count(fourth, "X")).toBe(1);

    expect(count(secret, "C")).toBeGreaterThanOrEqual(20);
    expect(
      count(secret, "Y") + count(secret, "J") + count(secret, "I")
    ).toBeGreaterThan(0);
  });

  it("getLevelRows и getLevelData отдают карту, воду и null для неизвестного", () => {
    expect(Array.isArray(getLevelRows("forest-1"))).toBe(true);
    expect(getLevelRows("forest-1")).toHaveLength(24);
    expect(getLevelRows("caves-1")).toHaveLength(24);
    expect(getLevelRows("snow-1")).toHaveLength(24);
    expect(getLevelRows("sky-1")).toHaveLength(24);
    expect(getLevelRows("castle-1")).toHaveLength(24);

    const data = getLevelData("caves-1");
    expect(data.rows).toEqual(levelRows("caves-1"));
    expect(data.water).toEqual(levelWater("caves-1"));

    expect(getLevelData("snow-1").rows).toEqual(levelRows("snow-1"));
    expect(getLevelData("sky-1").rows).toEqual(levelRows("sky-1"));
    expect(getLevelData("castle-1").rows).toEqual(levelRows("castle-1"));

    expect(getLevelRows("nope")).toBeNull();
    expect(getLevelData("nope")).toBeNull();
  });
});

describe("пак миров: Хрустальные пещеры", () => {
  it("все пещерные карты 120×24 и валидны", () => {
    for (const id of CAVES_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);

      expect(rows, id).toBeTruthy();
      expect(rows.length, id).toBe(24);
      expect(rows[0].length, id).toBeGreaterThanOrEqual(116);
      expect(rows[0].length, id).toBeLessThanOrEqual(120);
      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(isFinishReachable(rows).reachable, id).toBe(true);
    }
  });

  it("контракт способностей, воды и врагов пещер", () => {
    expect(count(levelWater("caves-1"), "~")).toBeGreaterThanOrEqual(12);
    expect(count(levelWater("caves-2"), "~")).toBeGreaterThanOrEqual(24);
    expect(count(levelWater("caves-3"), "~")).toBeGreaterThanOrEqual(28);
    expect(count(levelWater("caves-4"), "~")).toBeGreaterThanOrEqual(18);
    expect(count(levelWater("caves-secret"), "~")).toBeGreaterThanOrEqual(24);

    for (const id of CAVES_IDS) {
      const rows = levelRows(id);
      const enemies =
        count(rows, "E") +
        count(rows, "T") +
        count(rows, "^") +
        count(rows, "%");
      const coins = count(rows, "C");
      const checkpoints = count(rows, "F");

      expect(count(rows, "%"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "Y"), id).toBe(0);
      expect(enemies, id).toBeGreaterThanOrEqual(8);
      expect(enemies, id).toBeLessThanOrEqual(14);
      expect(checkpoints, id).toBeGreaterThanOrEqual(4);
      expect(checkpoints, id).toBeLessThanOrEqual(5);

      if (id === "caves-secret") {
        expect(count(rows, "%"), id).toBeGreaterThanOrEqual(3);
      }

      if (id === "caves-secret") {
        expect(coins, id).toBeGreaterThanOrEqual(30);
      } else {
        expect(coins, id).toBeGreaterThanOrEqual(42);
        expect(coins, id).toBeLessThanOrEqual(65);
      }
    }

    expect(count(levelRows("caves-1"), "2")).toBe(0);
    expect(count(levelRows("caves-2"), "2")).toBe(1);
    expect(count(levelRows("caves-3"), "2")).toBe(0);
    expect(count(levelRows("caves-4"), "2")).toBe(0);
    expect(count(levelRows("caves-secret"), "2")).toBe(0);

    expect(count(levelRows("caves-3"), "*")).toBe(1);
    expect(count(levelRows("caves-1"), "*")).toBe(0);
    expect(count(levelRows("caves-2"), "*")).toBe(0);
    expect(count(levelRows("caves-4"), "*")).toBe(0);
    expect(count(levelRows("caves-secret"), "*")).toBe(0);

    expect(count(levelRows("caves-4"), "Z")).toBe(1);
    expect(count(levelRows("caves-1"), "Z")).toBe(0);
    expect(count(levelRows("caves-2"), "Z")).toBe(0);
    expect(count(levelRows("caves-3"), "Z")).toBe(0);
    expect(count(levelRows("caves-secret"), "Z")).toBe(0);

    const boss = positions(levelRows("caves-4"), "Z")[0];
    const exit = positions(levelRows("caves-4"), "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);
  });

  it("старт, чекпоинты, босс, кристалл и реликвия стоят на земле", () => {
    for (const id of CAVES_IDS) {
      const rows = levelRows(id);

      for (const char of ["P", "F", "X", "Z", "2", "*"]) {
        for (const cell of positions(rows, char)) {
          expect(
            rows[cell.y + 1]?.[cell.x],
            `${id}: ${char} на (${cell.x},${cell.y}) не на земле`
          ).toBe("G");
        }
      }
    }
  });

  it("пещеры высокие и многоярусные, с вертикальными связками", () => {
    for (const id of CAVES_IDS) {
      const rows = levelRows(id);
      const tops = supportTops(rows);
      const heights = [...tops].sort((a, b) => a - b);
      const connectors = count(rows, "H") + count(rows, "V") + count(rows, "M");

      expect(connectors, id).toBeGreaterThanOrEqual(5);
      expect(count(rows, "V"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "H"), id).toBeGreaterThanOrEqual(1);
      expect(heights.length, id).toBeGreaterThanOrEqual(5);
      expect(Math.min(...heights), id).toBeLessThanOrEqual(8);
      expect(Math.max(...heights), id).toBeGreaterThanOrEqual(20);
    }
  });

  it("под водой есть монеты и реликвия", () => {
    const relic = positions(levelRows("caves-3"), "*")[0];
    expect(levelWater("caves-3")[relic.y][relic.x]).toBe("~");

    for (const id of CAVES_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);
      let underwater = 0;

      for (const cell of positions(rows, "C")) {
        if (water[cell.y]?.[cell.x] === "~") {
          underwater += 1;
        }
      }

      expect(underwater, `${id}: нет монет под водой`).toBeGreaterThan(0);
    }
  });

  it("вертикальные платформы V достижимы снизу", () => {
    for (const id of CAVES_IDS) {
      const rows = levelRows(id);

      for (const cell of positions(rows, "V")) {
        let supportY = -1;

        for (let y = cell.y + 1; y < rows.length; y++) {
          if (["G", "O", "M"].includes(rows[y][cell.x])) {
            supportY = y;
            break;
          }
        }

        expect(supportY, `${id}: под V нет опоры`).toBeGreaterThan(-1);

        const lowestTop = cell.y * 48 + 96;
        const gap = supportY * 48 - lowestTop;

        expect(
          gap,
          `${id}: V на (${cell.x},${cell.y}) недосягаема`
        ).toBeGreaterThanOrEqual(0);
        expect(
          gap,
          `${id}: V на (${cell.x},${cell.y}) слишком высоко`
        ).toBeLessThanOrEqual(140);
      }
    }
  });

  it("решётки не обходятся платформами сверху", () => {
    for (const id of CAVES_IDS) {
      const rows = levelRows(id);
      const gateColumns = new Set();

      for (const char of ["J", "I"]) {
        for (const cell of positions(rows, char)) {
          gateColumns.add(cell.x);
        }
      }

      for (const x of gateColumns) {
        let topY = rows.length;

        for (let y = 0; y < rows.length; y++) {
          if (rows[y][x] === "J" || rows[y][x] === "I") {
            topY = Math.min(topY, y);
          }
        }

        for (let y = 0; y < topY; y++) {
          for (
            let cx = Math.max(0, x - 5);
            cx <= Math.min(rows[y].length - 1, x + 5);
            cx++
          ) {
            expect(
              ["G", "O", "M", "V"].includes(rows[y][cx]),
              `${id}: платформа (${cx},${y}) над решёткой x=${x}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it("над боссом caves-4 есть запас высоты", () => {
    const rows = levelRows("caves-4");
    const boss = positions(rows, "Z")[0];

    for (let y = boss.y - 4; y < boss.y; y++) {
      for (let x = boss.x - 6; x <= boss.x + 2; x++) {
        expect(
          ["G", "O", "M", "V"].includes(rows[y][x]),
          `клетка (${x},${y}) над боссом`
        ).toBe(false);
      }
    }
  });
});

describe("пак миров: Снежные шпили", () => {
  it("все снежные карты 120×24 и валидны", () => {
    for (const id of SNOW_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);

      expect(rows, id).toBeTruthy();
      expect(rows.length, id).toBe(24);
      expect(rows[0].length, id).toBeGreaterThanOrEqual(116);
      expect(rows[0].length, id).toBeLessThanOrEqual(120);
      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(
        isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable,
        id
      ).toBe(true);
      expect(count(rows, "~"), id).toBe(0);
      expect(count(water, "~"), id).toBe(0);
    }
  });

  it("контракт якорей, падающих платформ и врагов", () => {
    for (const id of SNOW_IDS) {
      const rows = levelRows(id);
      const enemies =
        count(rows, "E") +
        count(rows, "T") +
        count(rows, "^") +
        count(rows, "%");
      const coins = count(rows, "C");
      const checkpoints = count(rows, "F");

      expect(count(rows, "%"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "L"), id).toBeGreaterThanOrEqual(3);
      expect(count(rows, "Y"), id).toBe(0);
      expect(enemies, id).toBeGreaterThanOrEqual(8);
      expect(enemies, id).toBeLessThanOrEqual(14);
      expect(checkpoints, id).toBeGreaterThanOrEqual(4);
      expect(checkpoints, id).toBeLessThanOrEqual(5);

      if (id === "snow-secret") {
        expect(count(rows, "%"), id).toBeGreaterThanOrEqual(3);
        expect(coins, id).toBeGreaterThanOrEqual(30);
        expect(count(rows, "A"), id).toBeGreaterThanOrEqual(4);
      } else {
        expect(coins, id).toBeGreaterThanOrEqual(42);
        expect(coins, id).toBeLessThanOrEqual(65);
      }
    }

    expect(count(levelRows("snow-1"), "A")).toBe(0);
    expect(count(levelRows("snow-1"), "3")).toBe(0);
    expect(count(levelRows("snow-2"), "3")).toBe(1);
    expect(count(levelRows("snow-2"), "A")).toBeGreaterThanOrEqual(3);
    expect(count(levelRows("snow-2"), "*")).toBe(0);

    expect(count(levelRows("snow-3"), "*")).toBe(1);
    expect(count(levelRows("snow-3"), "3")).toBe(0);
    expect(count(levelRows("snow-3"), "A")).toBeGreaterThanOrEqual(3);

    expect(count(levelRows("snow-4"), "Z")).toBe(1);
    expect(count(levelRows("snow-4"), "3")).toBe(0);
    expect(count(levelRows("snow-4"), "A")).toBeGreaterThanOrEqual(2);
    expect(count(levelRows("snow-4"), "*")).toBe(0);

    expect(count(levelRows("snow-secret"), "3")).toBe(0);
    expect(count(levelRows("snow-secret"), "*")).toBe(0);
    expect(count(levelRows("snow-secret"), "Z")).toBe(0);

    const boss = positions(levelRows("snow-4"), "Z")[0];
    const exit = positions(levelRows("snow-4"), "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);

    const crystal = positions(levelRows("snow-2"), "3")[0];
    const anchors = positions(levelRows("snow-2"), "A");

    expect(crystal.x).toBeLessThan(Math.min(...anchors.map(a => a.x)));
  });

  it("старт, чекпоинты, босс, кристалл и реликвия снегов стоят на земле", () => {
    for (const id of SNOW_IDS) {
      const rows = levelRows(id);

      for (const char of ["P", "F", "X", "Z", "3", "*"]) {
        for (const cell of positions(rows, char)) {
          expect(
            rows[cell.y + 1]?.[cell.x],
            `${id}: ${char} на (${cell.x},${cell.y}) не на земле`
          ).toBe("G");
        }
      }
    }
  });

  it("снежные шпили высокие, многоярусные и с вертикальными связками", () => {
    for (const id of SNOW_IDS) {
      const rows = levelRows(id);
      const tops = supportTops(rows);
      const heights = [...tops].sort((a, b) => a - b);
      const connectors = count(rows, "H") + count(rows, "V") + count(rows, "M");

      expect(connectors, id).toBeGreaterThanOrEqual(5);
      expect(count(rows, "V"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "H"), id).toBeGreaterThanOrEqual(1);
      expect(heights.length, id).toBeGreaterThanOrEqual(5);
      expect(Math.min(...heights), id).toBeLessThanOrEqual(8);
      expect(Math.max(...heights), id).toBeGreaterThanOrEqual(20);
    }
  });

  it("над боссом snow-4 есть запас высоты", () => {
    const rows = levelRows("snow-4");
    const boss = positions(rows, "Z")[0];

    for (let y = boss.y - 4; y < boss.y; y++) {
      for (let x = boss.x - 6; x <= boss.x + 2; x++) {
        expect(
          ["G", "O", "M", "V"].includes(rows[y][x]),
          `клетка (${x},${y}) над боссом`
        ).toBe(false);
      }
    }
  });
});

describe("пак миров: Небесные сады", () => {
  it("все небесные карты 120×24 и проходимы по контракту", () => {
    for (const id of SKY_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);

      expect(rows, id).toBeTruthy();
      expect(rows.length, id).toBe(24);
      expect(rows[0].length, id).toBeGreaterThanOrEqual(116);
      expect(rows[0].length, id).toBeLessThanOrEqual(120);
      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(count(rows, "~"), id).toBe(0);
      expect(count(water, "~"), id).toBe(0);
      expect(
        isFinishReachable(rows, {
          jumpRise: 2,
          glide: id !== "sky-1"
        }).reachable,
        id
      ).toBe(true);
      if (id === "sky-1") {
        expect(
          isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable
        ).toBe(true);
      } else {
        expect(
          isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable,
          `${id}: без планера не должен проходиться`
        ).toBe(false);
      }
    }
  });

  it("контракт планера, платформ и врагов небес", () => {
    for (const id of SKY_IDS) {
      const rows = levelRows(id);
      const enemies =
        count(rows, "E") +
        count(rows, "T") +
        count(rows, "^") +
        count(rows, "%");
      const coins = count(rows, "C");
      const checkpoints = count(rows, "F");

      expect(count(rows, "%"), id).toBeGreaterThanOrEqual(1);
      if (id === "sky-secret") {
        expect(count(rows, "%"), id).toBeGreaterThanOrEqual(3);
        expect(coins, id).toBeGreaterThanOrEqual(30);
      } else {
        expect(coins, id).toBeGreaterThanOrEqual(42);
        expect(coins, id).toBeLessThanOrEqual(65);
      }
      expect(checkpoints, id).toBeGreaterThanOrEqual(4);
      expect(checkpoints, id).toBeLessThanOrEqual(5);
      expect(enemies, id).toBeGreaterThanOrEqual(8);
      expect(enemies, id).toBeLessThanOrEqual(14);
      expect(count(rows, "V"), id).toBeGreaterThanOrEqual(3);
      expect(count(rows, "M"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "H"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "Y"), id).toBe(0);
      expect(count(rows, "A"), id).toBe(0);
      expect(count(rows, "1"), id).toBe(0);
      expect(count(rows, "2"), id).toBe(0);
      expect(count(rows, "3"), id).toBe(0);
    }

    expect(count(levelRows("sky-2"), "4")).toBe(1);
    for (const id of SKY_IDS) {
      if (id !== "sky-2") {
        expect(count(levelRows(id), "4"), id).toBe(0);
      }
    }
    const crystal = positions(levelRows("sky-2"), "4")[0];
    const platforms = positions(levelRows("sky-2"), "V");
    expect(crystal.x).toBeLessThan(Math.min(...platforms.map(p => p.x)));

    expect(count(levelRows("sky-3"), "*")).toBe(1);
    for (const id of SKY_IDS) {
      if (id !== "sky-3") {
        expect(count(levelRows(id), "*"), id).toBe(0);
      }
    }

    const bossRows = levelRows("sky-4");
    expect(count(bossRows, "Z")).toBe(1);
    for (const id of SKY_IDS) {
      if (id !== "sky-4") {
        expect(count(levelRows(id), "Z"), id).toBe(0);
      }
    }
    const boss = positions(bossRows, "Z")[0];
    const exit = positions(bossRows, "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);
  });

  it("небесные острова высокие, многоярусные и с опорами под V", () => {
    for (const id of SKY_IDS) {
      const rows = levelRows(id);
      const tops = supportTops(rows);
      const heights = [...tops].sort((a, b) => a - b);
      const connectors = count(rows, "H") + count(rows, "V") + count(rows, "M");

      expect(connectors, id).toBeGreaterThanOrEqual(5);
      expect(heights.length, id).toBeGreaterThanOrEqual(5);
      expect(Math.min(...heights), id).toBeLessThanOrEqual(8);
      expect(Math.max(...heights), id).toBeGreaterThanOrEqual(20);

      for (const cell of positions(rows, "V")) {
        let supportY = -1;
        for (let y = cell.y + 1; y < rows.length; y++) {
          if (["G", "O", "M"].includes(rows[y][cell.x])) {
            supportY = y;
            break;
          }
        }
        expect(supportY, `${id}: опора под V (${cell.x},${cell.y})`).toBeGreaterThan(-1);
        const gap = supportY * 48 - (cell.y * 48 + 96);
        expect(gap, `${id}: зазор V (${cell.x},${cell.y})`).toBeGreaterThanOrEqual(0);
        expect(gap, `${id}: зазор V (${cell.x},${cell.y})`).toBeLessThanOrEqual(140);
        expect(
          ["G", "O", "M", "V"].includes(rows[cell.y - 1]?.[cell.x]),
          `${id}: над V (${cell.x},${cell.y}) свободно`
        ).toBe(false);
        expect(
          ["G", "O", "M", "V"].includes(rows[cell.y - 2]?.[cell.x]),
          `${id}: над V (${cell.x},${cell.y}) 2 клетки свободно`
        ).toBe(false);
      }
    }
  });

  it("старт, чекпоинты, босс, кристалл и реликвия небес стоят на земле", () => {
    for (const id of SKY_IDS) {
      const rows = levelRows(id);

      for (const char of ["P", "F", "X", "Z", "4", "*"]) {
        for (const cell of positions(rows, char)) {
          expect(
            rows[cell.y + 1]?.[cell.x],
            `${id}: ${char} на (${cell.x},${cell.y}) не на земле`
          ).toBe("G");
        }
      }
    }
  });

  it("в sky-1 разрывы не длиннее трёх клеток или перекрыты M", () => {
    const rows = levelRows("sky-1");
    let run = 0;
    let longest = 0;

    for (let x = 0; x < rows[0].length; x++) {
      const bridged = rows[20][x] === "G" || rows[19][x] === "M";
      run = bridged ? 0 : run + 1;
      longest = Math.max(longest, run);
    }

    expect(longest).toBeLessThanOrEqual(3);
  });

  it("над боссом sky-4 есть запас высоты", () => {
    const rows = levelRows("sky-4");
    const boss = positions(rows, "Z")[0];

    for (let y = boss.y - 4; y < boss.y; y++) {
      for (let x = boss.x - 6; x <= boss.x + 2; x++) {
        expect(
          ["G", "O", "M", "V"].includes(rows[y][x]),
          `клетка (${x},${y}) над боссом`
        ).toBe(false);
      }
    }
  });
});

describe("пак миров: Каменный замок", () => {
  it("все замковые карты 120×24 и проходимы со всеми способностями", () => {
    for (const id of CASTLE_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);

      expect(rows, id).toBeTruthy();
      expect(rows.length, id).toBe(24);
      expect(rows[0].length, id).toBe(120);
      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(count(rows, "~"), id).toBe(0);
      expect(
        isFinishReachable(rows, { jumpRise: 2, glide: true }).reachable,
        id
      ).toBe(true);
    }
  });

  it("контракт замка: блоки, якоря, вода, враги и босс", () => {
    for (const id of CASTLE_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);
      const enemies =
        count(rows, "E") +
        count(rows, "T") +
        count(rows, "^") +
        count(rows, "%");
      const coins = count(rows, "C");
      const checkpoints = count(rows, "F");

      expect(count(rows, "%"), id).toBeGreaterThanOrEqual(1);
      if (id === "castle-secret") {
        expect(count(rows, "%"), id).toBeGreaterThanOrEqual(3);
        expect(coins, id).toBeGreaterThanOrEqual(30);
      } else {
        expect(coins, id).toBeGreaterThanOrEqual(42);
        expect(coins, id).toBeLessThanOrEqual(65);
      }
      expect(checkpoints, id).toBeGreaterThanOrEqual(4);
      expect(checkpoints, id).toBeLessThanOrEqual(5);
      expect(enemies, id).toBeGreaterThanOrEqual(8);
      expect(enemies, id).toBeLessThanOrEqual(14);
      expect(count(rows, "Y"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "A"), id).toBeGreaterThanOrEqual(1);
      expect(count(water, "~"), id).toBeGreaterThanOrEqual(1);
      expect(count(rows, "M"), id).toBeGreaterThanOrEqual(1);
      expect(
        (count(rows, "U") >= 1 && count(rows, "J") >= 1) ||
          (count(rows, "Q") >= 1 && count(rows, "I") >= 1),
        `${id}: нужна пара кнопка/решётка`
      ).toBe(true);
      expect(count(rows, "1"), id).toBe(0);
      expect(count(rows, "2"), id).toBe(0);
      expect(count(rows, "3"), id).toBe(0);
      expect(count(rows, "4"), id).toBe(0);
    }

    expect(count(levelRows("castle-3"), "*")).toBe(1);
    for (const id of CASTLE_IDS) {
      if (id !== "castle-3") {
        expect(count(levelRows(id), "*"), id).toBe(0);
      }
    }

    const first = levelRows("castle-1");
    expect(count(first, "U")).toBeGreaterThanOrEqual(1);
    expect(count(first, "J")).toBeGreaterThanOrEqual(1);

    const second = levelRows("castle-2");
    expect(count(second, "U")).toBeGreaterThanOrEqual(1);
    expect(count(second, "J")).toBeGreaterThanOrEqual(1);
    expect(count(second, "Q")).toBeGreaterThanOrEqual(1);
    expect(count(second, "I")).toBeGreaterThanOrEqual(1);

    const bossRows = levelRows("castle-4");
    expect(count(bossRows, "Z")).toBe(1);
    for (const id of CASTLE_IDS) {
      if (id !== "castle-4") {
        expect(count(levelRows(id), "Z"), id).toBe(0);
      }
    }
    const boss = positions(bossRows, "Z")[0];
    const exit = positions(bossRows, "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);
  });

  it("замковые ярусы, опоры под V и запас над боссом", () => {
    for (const id of CASTLE_IDS) {
      const rows = levelRows(id);
      const tops = supportTops(rows);
      const heights = [...tops].sort((a, b) => a - b);
      const connectors = count(rows, "H") + count(rows, "V") + count(rows, "M");

      expect(connectors, id).toBeGreaterThanOrEqual(5);
      expect(heights.length, id).toBeGreaterThanOrEqual(5);
      expect(Math.min(...heights), id).toBeLessThanOrEqual(8);
      expect(Math.max(...heights), id).toBeGreaterThanOrEqual(20);

      for (const cell of positions(rows, "V")) {
        let supportY = -1;
        for (let y = cell.y + 1; y < rows.length; y++) {
          if (["G", "O", "M"].includes(rows[y][cell.x])) {
            supportY = y;
            break;
          }
        }
        expect(supportY, `${id}: опора под V (${cell.x},${cell.y})`).toBeGreaterThan(-1);
        const gap = supportY * 48 - (cell.y * 48 + 96);
        expect(gap, `${id}: зазор V (${cell.x},${cell.y})`).toBeGreaterThanOrEqual(0);
        expect(gap, `${id}: зазор V (${cell.x},${cell.y})`).toBeLessThanOrEqual(140);
        expect(
          ["G", "O", "M", "V"].includes(rows[cell.y - 1]?.[cell.x]),
          `${id}: над V (${cell.x},${cell.y}) свободно`
        ).toBe(false);
        expect(
          ["G", "O", "M", "V"].includes(rows[cell.y - 2]?.[cell.x]),
          `${id}: над V (${cell.x},${cell.y}) 2 клетки свободно`
        ).toBe(false);
      }
    }

    const rows = levelRows("castle-4");
    const boss = positions(rows, "Z")[0];
    for (let y = boss.y - 4; y < boss.y; y++) {
      for (let x = boss.x - 6; x <= boss.x + 2; x++) {
        expect(
          ["G", "O", "M", "V"].includes(rows[y][x]),
          `клетка (${x},${y}) над боссом`
        ).toBe(false);
      }
    }
  });

  it("старт, чекпоинты, босс и реликвия замка стоят на земле", () => {
    for (const id of CASTLE_IDS) {
      const rows = levelRows(id);
      for (const char of ["P", "F", "X", "Z", "*"]) {
        for (const cell of positions(rows, char)) {
          expect(rows[cell.y + 1]?.[cell.x], `${id}: ${char} на (${cell.x},${cell.y})`).toBe("G");
        }
      }
    }
  });
});

describe("пак миров: Грозовой край", () => {
  it("все грозовые карты 120×24, темные и с факелами у старта", () => {
    for (const id of STORM_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);
      expect(rows, id).toBeTruthy();
      expect(rows).toHaveLength(24);
      expect(rows[0].length, id).toBe(120);
      expect(validateLevelRows(rows, water).errors, id).toEqual([]);
      expect(validateLevelRows(rows, water).warnings, id).toEqual([]);
      expect(isFinishReachable(rows, { jumpRise: 2, glide: true }).reachable, id).toBe(true);

      const torches = positions(rows, "t");
      expect(torches.length, id).toBeGreaterThanOrEqual(id === "storm-secret" ? 6 : 8);
      const start = positions(rows, "P")[0];
      expect(
        torches.some(torch => Math.abs(torch.x - start.x) <= 10),
        `${id}: факел рядом со стартом`
      ).toBe(true);

      for (const char of ["P", "F", "X", "t"]) {
        for (const cell of positions(rows, char)) {
          expect(rows[cell.y + 1]?.[cell.x], `${id}: ${char} на (${cell.x},${cell.y})`).toBe("G");
        }
      }
    }
  });

  it("в грозовом крае есть реликвия, босс и нет лишних кристаллов и воды", () => {
    for (const id of STORM_IDS) {
      const rows = levelRows(id);
      const water = levelWater(id);
      expect(rows.join(""), id).not.toContain("Y");
      expect(rows.join(""), id).not.toMatch(/[1234]/);
      expect(water.join(""), id).not.toContain("~");
      expect(count(rows, "Z"), id).toBe(id === "storm-4" ? 1 : 0);
      expect(count(rows, "*"), id).toBe(id === "storm-3" ? 1 : 0);
    }
    expect(count(levelRows("storm-4"), "Z")).toBe(1);
    const boss = positions(levelRows("storm-4"), "Z")[0];
    const exit = positions(levelRows("storm-4"), "X")[0];
    expect(exit.x).toBeGreaterThan(boss.x);
  });

  it("тёмные уровни освещены у старта, чекпоинтов и финиша, с ярусами и лестницами", () => {
    for (const id of STORM_IDS) {
      const rows = levelRows(id);
      const torches = positions(rows, "t");

      for (const marker of ["P", "F", "X"]) {
        const marks = positions(rows, marker);
        expect(marks.length, `${id}: ${marker}`).toBeGreaterThan(0);

        for (const cell of marks) {
          expect(
            torches.some(
              torch =>
                Math.abs(torch.x - cell.x) <= 10 &&
                Math.abs(torch.y - cell.y) <= 2
            ),
            `${id}: факел рядом с ${marker} (${cell.x},${cell.y})`
          ).toBe(true);
        }
      }

      expect(count(rows, "F"), id).toBeGreaterThanOrEqual(4);
      expect(count(rows, "H"), id).toBeGreaterThanOrEqual(2);
      const highGround = rows.slice(0, 19).join("").split("G").length - 1;
      expect(highGround, `${id}: верхние площадки`).toBeGreaterThanOrEqual(20);
    }

    const relicRows = levelRows("storm-3");
    const relic = positions(relicRows, "*")[0];
    expect(relic.y).toBeLessThanOrEqual(8);

    const bossRows = levelRows("storm-4");
    const boss = positions(bossRows, "Z")[0];
    const arenaTorches = positions(bossRows, "t").filter(
      torch => Math.abs(torch.x - boss.x) <= 12 && Math.abs(torch.y - boss.y) <= 2
    );
    expect(arenaTorches.length).toBeGreaterThanOrEqual(4);
    expect(arenaTorches.some(torch => torch.x < boss.x)).toBe(true);
    expect(arenaTorches.some(torch => torch.x > boss.x)).toBe(true);
    expect(count(levelRows("storm-secret"), "t")).toBeGreaterThanOrEqual(6);
  });
});
