// ============================================
// СБОРКА ПАКА «ЗАТЕРЯННЫЕ ТРОПЫ»
// ============================================
// Пять лабиринтов 64×40 из генератора: разные биомы, стили,
// сложности и замки способностей. Один сид — один и тот же уровень.

import fs from "node:fs";
import path from "node:path";
import { generateLabyrinthLevel } from "../src/core/labyrinth-generator.js";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";
import { buildPack } from "../src/core/level-pack.js";

const OUT_FILE = path.join("src", "data", "trails-pack.json");
const PACK_NAME = "Затерянные тропы";
const PACK_AUTHOR = "Генератор";

const ROUTES = [
  {
    seed: 20261213,
    biome: "forest",
    complexity: "easy",
    name: "Мшистый порог",
    note: "Лёгкий лесной лабиринт: петли, уступы и первые замки"
  },
  {
    seed: 20261209,
    biome: "snow",
    complexity: "normal",
    name: "Студёные коридоры",
    note: "Снежные колонны, лёд и крюк в кристалле"
  },
  {
    seed: 20261220,
    biome: "caves",
    complexity: "normal",
    name: "Гулкие залы",
    note: "Пещерные комнаты, факелы и замки в темноте"
  },
  {
    seed: 20261219,
    biome: "sky",
    complexity: "hard",
    name: "Небесная паутина",
    note: "Много петель и развилок, планер в кристалле"
  },
  {
    seed: 20261228,
    biome: "castle",
    complexity: "hard",
    name: "Тени замка",
    note: "Сложный замковый лабиринт с петлями и замками"
  }
];

function buildLevels() {
  const levels = [];

  for (const [index, route] of ROUTES.entries()) {
    const generated = generateLabyrinthLevel({
      seed: route.seed,
      width: 64,
      height: 40,
      biome: route.biome,
      complexity: route.complexity,
      name: route.name
    });
    const check = validateLevelRows(generated.rows, generated.water);
    const reachable = isFinishReachable(generated.rows, {
      jumpRise: 2,
      glide: false
    }).reachable;

    if (check.errors.length > 0 || check.warnings.length > 0 || !reachable) {
      throw new Error(
        `Уровень «${route.name}» не прошёл проверку: ` +
          JSON.stringify({
            errors: check.errors,
            warnings: check.warnings,
            reachable
          })
      );
    }

    const gateNames = generated.metrics.abilityGates.map(
      gate => gate.ability
    );
    const coins = generated.rows.join("").split("C").length - 1;
    const torches = generated.rows.join("").split("t").length - 1;

    console.log(
      `${route.name}: ${generated.width}×${generated.height}, ` +
        `${generated.biome}/${generated.style}/${generated.complexity}, ` +
        `комнат ${generated.metrics.rooms}, петель ${generated.metrics.loops}, ` +
        `путь ${generated.metrics.pathRooms}, монет ${coins}, факелов ${torches}, ` +
        `замки: ${gateNames.length > 0 ? gateNames.join(", ") : "нет"}`
    );

    levels.push({
      name: route.name,
      biome: generated.biome,
      author: PACK_AUTHOR,
      note: `${route.note} · сид ${route.seed}`,
      order: index,
      abilities: generated.abilities,
      water: generated.water,
      rows: generated.rows
    });
  }

  return levels;
}

const pack = buildPack(buildLevels(), PACK_NAME, PACK_AUTHOR);

if (pack.levels.length !== ROUTES.length) {
  throw new Error("Не все уровни пака прошли разбор");
}

fs.writeFileSync(OUT_FILE, JSON.stringify(pack, null, 2) + "\n", "utf8");
console.log(`Готово: ${OUT_FILE} (${pack.levels.length} уровней)`);
