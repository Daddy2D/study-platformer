import { describe, expect, it } from "vitest";
import {
  DEMO_LABYRINTH_SEED,
  LABYRINTH_HEIGHT,
  LABYRINTH_WIDTH,
  createSeededRandom,
  describeLabyrinthMetrics,
  generateLabyrinthLevel
} from "../src/core/labyrinth-generator.js";
import { validateLevelRows } from "../src/core/level-format.js";
import {
  analyzeReachability,
  isFinishReachable
} from "../src/core/level-reach.js";

function count(rows, char) {
  return rows.join("").split(char).length - 1;
}

describe("генератор лабиринта", () => {
  it("сид детерминирует и карту, и метрики", () => {
    const first = generateLabyrinthLevel({ seed: 12345 });
    const second = generateLabyrinthLevel({ seed: 12345 });
    const other = generateLabyrinthLevel({ seed: 54321 });

    expect(first.rows).toEqual(second.rows);
    expect(first.metrics).toEqual(second.metrics);
    expect(first.rows).not.toEqual(other.rows);

    const rngA = createSeededRandom(7);
    const rngB = createSeededRandom(7);
    expect([rngA(), rngA(), rngA()]).toEqual([rngB(), rngB(), rngB()]);
  });

  it("демо-уровень 64×40 корректен, проходим и нелинеен", () => {
    const level = generateLabyrinthLevel({ seed: DEMO_LABYRINTH_SEED });
    const { rows, metrics, water } = level;

    expect(level.width).toBe(LABYRINTH_WIDTH);
    expect(level.height).toBe(LABYRINTH_HEIGHT);
    expect(rows).toHaveLength(40);
    expect(rows.every(row => row.length === 64)).toBe(true);
    expect(water).toHaveLength(40);

    const check = validateLevelRows(rows, water);
    expect(check.errors).toEqual([]);
    expect(check.warnings).toEqual([]);

    expect(count(rows, "P")).toBe(1);
    expect(count(rows, "X")).toBe(1);
    expect(isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable).toBe(true);
    expect(isFinishReachable(rows, { jumpRise: 5 }).reachable).toBe(true);

    expect(metrics.rooms).toBe(30);
    expect(metrics.loops).toBeGreaterThanOrEqual(4);
    expect(metrics.verticalLinks).toBeGreaterThanOrEqual(4);
    expect(metrics.deadEndRooms).toBeGreaterThanOrEqual(2);
    expect(metrics.pathRooms).toBeGreaterThanOrEqual(5);
    expect(metrics.branchRooms).toBeGreaterThanOrEqual(3);
    expect(metrics.startRoom).not.toEqual(metrics.finishRoom);
    expect(metrics.reachable).toBe(true);
    expect(metrics.validationErrors).toEqual([]);
    expect(metrics.validationWarnings).toEqual([]);
    expect(describeLabyrinthMetrics(metrics)).toContain("петель");
  });

  it("старт и финиш стоят на полу, чекпоинты и враги есть", () => {
    const { rows } = generateLabyrinthLevel({ seed: DEMO_LABYRINTH_SEED });

    for (const char of ["P", "X", "F", "C", "E"]) {
      for (let y = 0; y < rows.length; y++) {
        for (let x = 0; x < rows[y].length; x++) {
          if (rows[y][x] !== char) continue;
          expect(rows[y + 1]?.[x], `${char} (${x},${y})`).toBe("G");
        }
      }
    }

    expect(count(rows, "F")).toBeGreaterThanOrEqual(2);
    expect(count(rows, "C")).toBeGreaterThanOrEqual(30);
    expect(count(rows, "E")).toBeGreaterThanOrEqual(6);
  });

  it("на разных сидах старт и финиш бывают с разных сторон", () => {
    const startColumns = new Set();
    const finishColumns = new Set();
    const startFloors = new Set();
    const finishFloors = new Set();

    for (let seed = 1; seed <= 24; seed++) {
      const { rows, metrics } = generateLabyrinthLevel({ seed });
      expect(metrics.reachable, `сид ${seed}`).toBe(true);
      expect(metrics.validationErrors, `сид ${seed}`).toEqual([]);
      expect(metrics.loops, `сид ${seed}`).toBeGreaterThanOrEqual(4);
      expect(metrics.pathRooms, `сид ${seed}`).toBeGreaterThanOrEqual(5);

      startColumns.add(Math.floor(metrics.startRoom.column / 3));
      finishColumns.add(Math.floor(metrics.finishRoom.column / 3));
      startFloors.add(metrics.startRoom.floor);
      finishFloors.add(metrics.finishRoom.floor);

      const startRow = metrics.startCell.y;
      const finishRow = metrics.finishCell.y;
      expect(rows[startRow][metrics.startCell.x]).toBe("P");
      expect(rows[finishRow][metrics.finishCell.x]).toBe("X");
    }

    expect(startColumns.size).toBeGreaterThanOrEqual(2);
    expect(startFloors.size).toBeGreaterThanOrEqual(2);
    expect(finishColumns.size).toBeGreaterThanOrEqual(2);
    expect(finishFloors.size).toBeGreaterThanOrEqual(2);
  });

  it("биом и стиль добавляют комнатные шаблоны, факелы и лёд", () => {
    const normal = generateLabyrinthLevel({ seed: DEMO_LABYRINTH_SEED });
    expect(normal.metrics.biome).toBe("grass");
    expect(normal.metrics.style).toBe("meadow");
    expect(
      normal.metrics.features.pillars +
        normal.metrics.features.ledges +
        normal.metrics.features.terraces
    ).toBeGreaterThan(0);

    const snow = generateLabyrinthLevel({
      seed: DEMO_LABYRINTH_SEED,
      biome: "snow"
    });
    expect(snow.metrics.biome).toBe("snow");
    expect(snow.metrics.style).toBe("snow");
    expect(snow.metrics.features.iceCells).toBeGreaterThan(0);
    expect(
      snow.metrics.features.pillars +
        snow.metrics.features.ledges +
        snow.metrics.features.terraces
    ).toBeGreaterThan(0);
    expect(snow.metrics.reachable).toBe(true);
    const snowCheck = validateLevelRows(snow.rows, snow.water);
    expect(snowCheck.errors).toEqual([]);
    expect(snowCheck.warnings).toEqual([]);
  });

  it("грозовой стиль ставит факелы в каждой комнате", () => {
    const storm = generateLabyrinthLevel({
      seed: 123,
      biome: "storm"
    });
    expect(storm.metrics.style).toBe("storm");
    expect(storm.metrics.features.torches).toBeGreaterThanOrEqual(
      storm.metrics.rooms
    );
    expect(
      isFinishReachable(storm.rows, { jumpRise: 2, glide: false }).reachable
    ).toBe(true);
    const check = validateLevelRows(storm.rows, storm.water);
    expect(check.errors).toEqual([]);
    expect(check.warnings).toEqual([]);
  });

  it("сложность меняет число петель и врагов", () => {
    const easy = generateLabyrinthLevel({
      seed: DEMO_LABYRINTH_SEED,
      complexity: "easy"
    });
    const normal = generateLabyrinthLevel({
      seed: DEMO_LABYRINTH_SEED,
      complexity: "normal"
    });
    const hard = generateLabyrinthLevel({
      seed: DEMO_LABYRINTH_SEED,
      complexity: "hard"
    });

    expect(easy.metrics.complexity).toBe("easy");
    expect(normal.metrics.complexity).toBe("normal");
    expect(hard.metrics.complexity).toBe("hard");
    expect(easy.metrics.loops).toBeGreaterThanOrEqual(3);
    expect(easy.metrics.loops).toBeLessThanOrEqual(normal.metrics.loops);
    expect(normal.metrics.loops).toBeLessThanOrEqual(hard.metrics.loops);
    expect(hard.metrics.loops).toBeGreaterThanOrEqual(6);
    expect(count(easy.rows, "E")).toBeLessThan(count(hard.rows, "E"));
  });

  it("стиль задаётся отдельно от биома, размеры 48×32 и 80×40 работают", () => {
    const compact = generateLabyrinthLevel({
      seed: DEMO_LABYRINTH_SEED,
      biome: "grass",
      style: "caves",
      width: 48,
      height: 32
    });

    expect(compact.metrics.style).toBe("caves");
    expect(compact.metrics.biome).toBe("grass");
    expect(compact.metrics.rooms).toBe(16);
    expect(compact.width).toBe(48);
    expect(compact.height).toBe(32);
    expect(compact.rows).toHaveLength(32);
    expect(compact.rows.every(row => row.length === 48)).toBe(true);
    expect(compact.metrics.reachable).toBe(true);
    expect(compact.metrics.features.torches).toBeGreaterThan(0);
    const compactCheck = validateLevelRows(compact.rows, compact.water);
    expect(compactCheck.errors).toEqual([]);
    expect(compactCheck.warnings).toEqual([]);

    const large = generateLabyrinthLevel({ seed: 42, width: 80, height: 40 });
    expect(large.metrics.rooms).toBe(35);
    expect(large.metrics.reachable).toBe(true);
    expect(validateLevelRows(large.rows, large.water).errors).toEqual([]);
  });

  it("ключ и дверь запирают часть лабиринта", () => {
    let lockedCount = 0;

    for (let seed = 1; seed <= 20; seed++) {
      const level = generateLabyrinthLevel({ seed });
      const { rows, metrics } = level;
      const check = validateLevelRows(rows, level.water);

      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(metrics.lock === null || Boolean(metrics.lock?.door), `сид ${seed}`).toBe(true);

      const doors = count(rows, "D");
      const keys = count(rows, "K");

      if (metrics.lock) {
        lockedCount++;
        expect(doors, `сид ${seed}`).toBe(1);
        expect(keys, `сид ${seed}`).toBe(1);
        expect(rows[metrics.lock.door.y][metrics.lock.door.x]).toBe("D");
        expect(rows[metrics.lock.key.y][metrics.lock.key.x]).toBe("K");

        // Если закрыть проём и убрать ключ, финиш становится недостижим.
        const blocked = rows.map(row => row.split(""));
        blocked[metrics.lock.key.y][metrics.lock.key.x] = ".";
        blocked[metrics.lock.door.y][metrics.lock.door.x] = "G";
        blocked[metrics.lock.door.y - 1][metrics.lock.door.x] = "G";
        expect(
          isFinishReachable(blocked.map(row => row.join("")), {
            jumpRise: 2,
            glide: false
          }).reachable,
          `сид ${seed}`
        ).toBe(false);
      } else {
        expect(doors, `сид ${seed}`).toBe(0);
        expect(keys, `сид ${seed}`).toBe(0);
      }
    }

    expect(lockedCount).toBeGreaterThan(0);
  });

  it("кристаллы открывают способности и запирают путь", () => {
    const counts = { push: 0, swim: 0, hook: 0, glide: 0 };
    const crystalChars = { push: "1", swim: "2", hook: "3", glide: "4" };

    for (let seed = 1; seed <= 48; seed++) {
      const level = generateLabyrinthLevel({ seed });
      const { rows, water, abilities, metrics } = level;
      const check = validateLevelRows(rows, water);

      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(Array.isArray(metrics.abilityGates), `сид ${seed}`).toBe(true);
      expect(abilities, `сид ${seed}`).toBeTruthy();

      const gateAbilities = metrics.abilityGates.map(gate => gate.ability);
      expect(new Set(gateAbilities).size, `сид ${seed}`).toBe(
        gateAbilities.length
      );

      for (const gate of metrics.abilityGates) {
        expect(abilities[gate.ability], `сид ${seed}`).toBe(false);
        expect(
          rows[gate.crystal.y][gate.crystal.x],
          `сид ${seed} кристалл`
        ).toBe(crystalChars[gate.ability]);

        if (gate.ability === "push") {
          expect(rows[gate.gate.y][gate.gate.x], `сид ${seed}`).toBe("Y");
          expect(
            rows[gate.gate.y - 1][gate.gate.x],
            `сид ${seed} потолок`
          ).toBe("G");
        } else if (gate.ability === "swim") {
          expect(water[gate.gate.y][gate.gate.x], `сид ${seed}`).toBe("~");
          expect(water[gate.gate.y - 1][gate.gate.x], `сид ${seed}`).toBe("~");
        } else if (gate.ability === "hook") {
          expect(rows[gate.gate.y][gate.gate.x], `сид ${seed}`).toBe("S");
          expect(rows[gate.gate.y - 1][gate.gate.x], `сид ${seed}`).toBe("S");
          expect(rows[gate.anchor.y][gate.anchor.x], `сид ${seed}`).toBe("A");
        } else if (gate.ability === "glide") {
          expect(rows[gate.gate.y][gate.gate.x], `сид ${seed}`).toBe("S");
          expect(rows[gate.exit.y][gate.exit.x], `сид ${seed}`).toBe("X");
        }
      }

      counts.push += gateAbilities.includes("push") ? 1 : 0;
      counts.swim += gateAbilities.includes("swim") ? 1 : 0;
      counts.hook += gateAbilities.includes("hook") ? 1 : 0;
      counts.glide += gateAbilities.includes("glide") ? 1 : 0;

      if (gateAbilities.length > 0) {
        const locked = analyzeReachability(rows, {
          jumpRise: 2,
          abilities,
          water,
          hazards: true,
          full: true
        });

        expect(locked.reachable, `сид ${seed}`).toBe(false);

        const owned = { ...abilities };
        let solved = false;

        for (let step = 0; step < 5; step++) {
          const result = analyzeReachability(rows, {
            jumpRise: 2,
            abilities: owned,
            water,
            hazards: true,
            full: true
          });

          if (result.reachable) {
            solved = true;
            break;
          }

          let gained = false;

          for (const gate of metrics.abilityGates) {
            if (owned[gate.ability]) {
              continue;
            }

            const picked = result.visited.some(
              cell =>
                cell.x === gate.crystal.x && cell.y === gate.crystal.y
            );

            if (picked) {
              owned[gate.ability] = true;
              gained = true;
            }
          }

          if (!gained) {
            break;
          }
        }

        if (!solved) {
          const remaining = metrics.abilityGates.filter(
            gate => !owned[gate.ability]
          );
          const onlyGlide =
            owned.glide === true &&
            remaining.length === 0 &&
            metrics.abilityGates.some(gate => gate.ability === "glide") &&
            metrics.abilityGates
              .filter(gate => gate.ability !== "glide")
              .every(gate => owned[gate.ability]);

          if (onlyGlide) {
            solved = true;
          }
        }

        expect(solved, `сид ${seed}`).toBe(true);
      } else {
        expect(abilities).toEqual({
          push: true,
          swim: true,
          hook: true,
          glide: true
        });
      }
    }

    expect(counts.push).toBeGreaterThan(0);
    expect(counts.swim).toBeGreaterThan(0);
    expect(counts.hook).toBeGreaterThan(0);
    expect(counts.glide).toBeGreaterThan(0);
  }, 30000);

  it("комнатные шаблоны: мостики, сокровищницы и водоёмы", () => {
    const totals = { bridges: 0, treasures: 0, waterPools: 0 };

    for (let seed = 1; seed <= 24; seed++) {
      const level = generateLabyrinthLevel({ seed });
      const { features } = level.metrics;
      const check = validateLevelRows(level.rows, level.water);

      totals.bridges += features.bridges;
      totals.treasures += features.treasures;
      totals.waterPools += features.waterPools;

      expect(check.errors, `сид ${seed}`).toEqual([]);
      expect(check.warnings, `сид ${seed}`).toEqual([]);
      expect(level.metrics.reachable, `сид ${seed}`).toBe(true);

      if (features.bridges > 0) {
        expect(level.rows.join(""), `сид ${seed}: мостик O`).toContain("O");
      }

      if (features.waterPools > 0) {
        expect(level.water.join(""), `сид ${seed}: водоём в слое water`).toContain(
          "~"
        );
      }
    }

    expect(totals.bridges).toBeGreaterThan(0);
    expect(totals.treasures).toBeGreaterThan(0);
    expect(totals.waterPools).toBeGreaterThan(0);
  }, 30000);

  it("все стили и биомы дают проходимые карты без предупреждений", () => {
    const pairs = [
      ["grass", "meadow"],
      ["forest", "forest"],
      ["caves", "caves"],
      ["snow", "snow"],
      ["sky", "sky"],
      ["castle", "castle"],
      ["storm", "storm"]
    ];

    for (const [biome, style] of pairs) {
      for (const seed of [1, 7, DEMO_LABYRINTH_SEED]) {
        const level = generateLabyrinthLevel({ seed, biome });
        const check = validateLevelRows(level.rows, level.water);

        expect(level.metrics.style, `${biome} ${seed}`).toBe(style);
        expect(level.metrics.reachable, `${biome} ${seed}`).toBe(true);
        expect(check.errors, `${biome} ${seed}`).toEqual([]);
        expect(check.warnings, `${biome} ${seed}`).toEqual([]);
        expect(level.metrics.validationWarnings, `${biome} ${seed}`).toEqual([]);
      }
    }
  });
});
