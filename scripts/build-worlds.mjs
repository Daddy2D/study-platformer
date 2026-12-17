// ============================================
// СБОРКА ПАКА «БОЛЬШОЙ МИР» (УРОВНИ ЛЕСА)
// ============================================
// Детерминированный генератор пяти уровней мира «Шёпот леса».
// Карты строятся из простых комнат и проверяются форматом,
// достижимостью финиша и контрактом уровня.

import fs from "node:fs";
import path from "node:path";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";
import { WORLDS } from "../src/data/worlds.js";

const OUT_FILE = path.join("src", "data", "worlds-pack.json");
const GROUND = 17;
const WALK = GROUND - 1;
const HEIGHT = 20;

// ---------- маленький DSL для карт ----------

function createMap(width, height = HEIGHT) {
  return Array.from({ length: height }, () => new Array(width).fill("."));
}

function put(grid, x, y, char) {
  if (!grid[y] || x < 0 || x >= grid[0].length) {
    throw new Error(`Клетка (${x}, ${y}) вне карты`);
  }

  grid[y][x] = char;
}

function rect(grid, x0, y0, x1, y1, char) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      put(grid, x, y, char);
    }
  }
}

function ground(grid, x0, x1) {
  rect(grid, x0, GROUND, x1, grid.length - 1, "G");
}

function pit(grid, x0, x1) {
  rect(grid, x0, GROUND, x1, grid.length - 1, ".");
}

function coins(grid, x0, x1, y = WALK) {
  for (let x = x0; x <= x1; x++) {
    put(grid, x, y, "C");
  }
}

function platform(grid, x0, x1, y) {
  rect(grid, x0, y, x1, y, "G");
}

// Стена в колонке x с проходом-решёткой в клетке (x, WALK).
function gateWall(grid, x, gateChar, top = 10) {
  rect(grid, x, top, x, WALK - 1, "G");
  put(grid, x, WALK, gateChar);
}

function toRows(grid) {
  return grid.map(row => row.join(""));
}

// ---------- уровни ----------

function buildForest1() {
  const g = createMap(100);

  ground(g, 0, 99);
  put(g, 2, WALK, "P");
  put(g, 97, WALK, "X");

  // Вход: монеты, чекпоинт и первая золотая кнопка.
  coins(g, 4, 6);
  put(g, 10, WALK, "F");
  coins(g, 13, 15);
  put(g, 17, WALK, "U");
  gateWall(g, 20, "J");
  coins(g, 22, 23);
  put(g, 24, WALK, "E");

  // Ступеньки к синей кнопке.
  platform(g, 27, 29, 15);
  coins(g, 27, 29, 14);
  platform(g, 31, 33, 13);
  coins(g, 31, 33, 12);
  put(g, 35, WALK, "Q");
  coins(g, 36, 37);
  gateWall(g, 39, "I");
  put(g, 41, WALK, "F");

  // Яма с монетами и платформа со стрелком.
  pit(g, 44, 46);
  coins(g, 44, 46, 14);
  platform(g, 49, 51, 15);
  put(g, 50, 14, "T");
  coins(g, 49, 49, 14);
  coins(g, 51, 51, 14);

  // Шипы и летун.
  put(g, 55, WALK, "S");
  coins(g, 54, 56, 14);
  put(g, 60, 13, "^");
  coins(g, 58, 62);
  put(g, 65, WALK, "E");
  put(g, 68, WALK, "E");

  // Двухклеточная стенка-ступенька.
  rect(g, 70, 15, 71, 16, "G");
  coins(g, 70, 71, 14);
  put(g, 74, WALK, "F");
  pit(g, 78, 80);
  coins(g, 78, 80, 14);
  put(g, 84, WALK, "E");
  put(g, 86, WALK, "F");
  coins(g, 88, 92);

  return toRows(g);
}

function buildForest2() {
  const g = createMap(100);

  ground(g, 0, 99);
  put(g, 2, WALK, "P");
  put(g, 97, WALK, "X");

  coins(g, 4, 6);
  put(g, 10, WALK, "F");
  coins(g, 12, 14);
  coins(g, 15, 17);

  // Кристалл способности «Толчок» на главном пути.
  put(g, 18, WALK, "1");
  put(g, 21, WALK, "F");
  coins(g, 23, 25);
  put(g, 27, WALK, "E");

  // Блок-ступенька к трёхклеточной стене.
  put(g, 30, WALK, "Y");
  rect(g, 32, 14, 32, 16, "G");
  coins(g, 31, 33, 13);
  put(g, 36, WALK, "F");
  coins(g, 37, 39);

  // Стрелок на земле.
  put(g, 44, WALK, "T");
  put(g, 46, WALK, "E");

  // Блок и верхняя полка.
  put(g, 50, WALK, "Y");
  platform(g, 53, 56, 14);
  coins(g, 53, 56, 13);
  put(g, 60, WALK, "F");
  put(g, 58, 13, "^");

  // Туннель с блоком и монетами на крыше.
  rect(g, 64, 15, 68, 15, "G");
  put(g, 63, WALK, "Y");
  coins(g, 64, 68, 14);

  pit(g, 72, 74);
  coins(g, 72, 74, 14);
  put(g, 78, WALK, "E");
  put(g, 80, WALK, "F");
  put(g, 84, 13, "^");
  pit(g, 86, 88);
  coins(g, 86, 88, 14);
  coins(g, 90, 94);

  return toRows(g);
}

function buildForest3() {
  const g = createMap(100);

  ground(g, 0, 99);
  put(g, 2, WALK, "P");
  put(g, 97, WALK, "X");

  coins(g, 4, 6);
  put(g, 8, WALK, "F");
  coins(g, 10, 12);

  // Верхний маршрут из платформ.
  platform(g, 14, 16, 15);
  coins(g, 14, 16, 14);
  platform(g, 18, 21, 13);
  coins(g, 18, 21, 12);
  platform(g, 23, 25, 15);
  coins(g, 23, 25, 14);
  put(g, 20, WALK, "E");

  // Синяя кнопка на земле, за решёткой — реликвия в тайнике под крышей.
  put(g, 26, WALK, "Q");
  rect(g, 30, 14, 36, 14, "G"); // крыша тайника
  rect(g, 30, 15, 30, 15, "G");
  put(g, 30, WALK, "I");
  rect(g, 36, 15, 36, 16, "G");
  put(g, 33, WALK, "*");
  put(g, 32, WALK, "C");
  put(g, 34, WALK, "C");
  coins(g, 31, 35, 13); // монеты над крышей

  // Ступенька на крышу и спуск.
  platform(g, 27, 29, 15);
  coins(g, 27, 29, 14);
  put(g, 42, 13, "^");
  put(g, 41, WALK, "E");

  // Золотая кнопка и решётка.
  coins(g, 44, 45);
  put(g, 46, WALK, "U");
  gateWall(g, 49, "J");
  put(g, 52, WALK, "F");

  // Платформы со стрелком и яма.
  platform(g, 55, 57, 15);
  put(g, 56, 14, "T");
  coins(g, 55, 55, 14);
  coins(g, 57, 57, 14);
  platform(g, 59, 61, 13);
  coins(g, 59, 61, 12);
  put(g, 66, 13, "^");
  pit(g, 65, 67);
  coins(g, 65, 67, 14);
  put(g, 73, WALK, "S");
  coins(g, 72, 74, 14);
  put(g, 78, WALK, "E");
  put(g, 81, WALK, "F");
  coins(g, 82, 84);
  pit(g, 88, 90);
  coins(g, 88, 90, 14);
  coins(g, 92, 95);

  return toRows(g);
}

function buildForest4() {
  const g = createMap(100);

  ground(g, 0, 99);
  put(g, 2, WALK, "P");
  put(g, 97, WALK, "X");

  coins(g, 4, 6);
  put(g, 8, WALK, "F");

  // Ступеньки.
  coins(g, 11, 13);
  platform(g, 14, 16, 15);
  coins(g, 14, 16, 14);
  platform(g, 18, 20, 13);
  coins(g, 18, 20, 12);
  put(g, 23, WALK, "E");
  put(g, 25, WALK, "F");

  // Блок и стена.
  put(g, 30, WALK, "Y");
  rect(g, 32, 14, 32, 16, "G");
  coins(g, 31, 33, 13);
  put(g, 37, WALK, "E");

  // Золотая пара.
  put(g, 40, WALK, "U");
  coins(g, 41, 42);
  gateWall(g, 43, "J");
  put(g, 45, 13, "^");

  // Синяя пара.
  put(g, 47, WALK, "Q");
  coins(g, 48, 49);
  gateWall(g, 50, "I");
  put(g, 53, WALK, "F");

  // Платформы и яма перед ареной.
  pit(g, 58, 60);
  coins(g, 58, 60, 14);
  put(g, 55, WALK, "E");
  platform(g, 63, 65, 15);
  coins(g, 63, 65, 14);
  put(g, 68, WALK, "E");
  put(g, 61, 13, "^");

  // Арена Лесного стража.
  put(g, 73, WALK, "F");
  coins(g, 76, 78, 14);
  put(g, 82, WALK, "Z");
  coins(g, 88, 90);

  return toRows(g);
}

function buildForestSecret() {
  const g = createMap(90);

  ground(g, 0, 89);
  put(g, 2, WALK, "P");
  put(g, 87, WALK, "X");

  coins(g, 4, 6);
  put(g, 8, WALK, "F");

  // Ступеньки.
  platform(g, 12, 14, 15);
  coins(g, 12, 14, 14);
  platform(g, 16, 18, 13);
  coins(g, 16, 18, 12);
  put(g, 21, WALK, "E");
  put(g, 23, WALK, "F");

  // Туннель с блоком и крышей-полкой.
  rect(g, 26, 15, 31, 15, "G");
  put(g, 24, WALK, "Y");
  coins(g, 26, 31, 14);
  put(g, 34, 13, "^");
  put(g, 36, WALK, "E");

  // Синяя пара.
  put(g, 38, WALK, "Q");
  coins(g, 39, 40);
  gateWall(g, 41, "I");
  put(g, 44, WALK, "F");

  // Яма.
  pit(g, 46, 48);
  coins(g, 46, 48, 14);
  put(g, 53, 13, "^");

  // Золотая пара.
  put(g, 51, WALK, "U");
  coins(g, 52, 53);
  gateWall(g, 55, "J");

  // Платформа и вторая яма.
  platform(g, 58, 60, 15);
  coins(g, 58, 60, 14);
  put(g, 62, 13, "^");
  pit(g, 63, 65);
  coins(g, 63, 65, 14);
  put(g, 68, WALK, "F");

  // Стена с блоком.
  put(g, 72, WALK, "Y");
  rect(g, 74, 14, 74, 16, "G");
  coins(g, 73, 75, 13);
  put(g, 79, WALK, "E");
  put(g, 81, 13, "^");
  coins(g, 80, 82);
  put(g, 84, WALK, "F");
  coins(g, 85, 86);

  return toRows(g);
}

const BUILDERS = {
  "forest-1": buildForest1,
  "forest-2": buildForest2,
  "forest-3": buildForest3,
  "forest-4": buildForest4,
  "forest-secret": buildForestSecret
};

// ---------- проверки ----------

function countChar(rows, char) {
  return rows.join("").split(char).length - 1;
}

function findX(rows, char) {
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

function validateLevel(levelMeta, rows) {
  const problems = [];
  const width = rows[0]?.length ?? 0;
  const height = rows.length;

  if (rows.some(row => row.length !== width)) {
    problems.push("строки разной длины");
  }

  if (width < 90 || width > 120 || height < 18 || height > 24) {
    problems.push(`размер ${width}×${height} вне 90–120 × 18–24`);
  }

  const check = validateLevelRows(rows);

  for (const error of check.errors) {
    problems.push(`ошибка: ${error}`);
  }

  for (const warning of check.warnings) {
    problems.push(`предупреждение: ${warning}`);
  }

  if (!isFinishReachable(rows).reachable) {
    problems.push("финиш недостижим");
  }

  if (countChar(rows, "P") !== 1) {
    problems.push("нужен ровно один P");
  }

  if (countChar(rows, "X") !== 1) {
    problems.push("нужен ровно один X");
  }

  const coins = countChar(rows, "C");
  const checkpoints = countChar(rows, "F");
  const enemies =
    countChar(rows, "E") + countChar(rows, "T") + countChar(rows, "^");
  const blocks = countChar(rows, "Y");
  const crystals = countChar(rows, "1");
  const relics = countChar(rows, "*");
  const bosses = countChar(rows, "Z");

  if (checkpoints < 3 || checkpoints > 5) {
    problems.push(`чекпоинтов ${checkpoints}, нужно 3–5`);
  }

  if (levelMeta.kind === "secret") {
    if (coins < 20) {
      problems.push(`монет ${coins}, нужно не меньше 20`);
    }
  } else if (coins < 30 || coins > 50) {
    problems.push(`монет ${coins}, нужно 30–50`);
  }

  if (enemies < 6 || enemies > 12) {
    problems.push(`врагов ${enemies}, нужно 6–12`);
  }

  if (levelMeta.id === "forest-1") {
    if (blocks > 0) problems.push("в forest-1 не должно быть блоков Y");
    if (crystals > 0) problems.push("в forest-1 не должно быть кристаллов");
    if (relics > 0) problems.push("в forest-1 не должно быть реликвии");
    if (countChar(rows, "U") < 1 || countChar(rows, "J") < 1) {
      problems.push("в forest-1 нужна золотая пара U/J");
    }
    if (countChar(rows, "Q") < 1 || countChar(rows, "I") < 1) {
      problems.push("в forest-1 нужна синяя пара Q/I");
    }
  }

  if (levelMeta.id === "forest-2") {
    if (crystals !== 1) problems.push("в forest-2 нужен ровно один кристалл 1");
    if (blocks < 3) problems.push("в forest-2 нужно минимум 3 блока Y");
    if (relics > 0) problems.push("в forest-2 не должно быть реликвии");

    const crystal = findX(rows, "1")[0];

    for (const block of findX(rows, "Y")) {
      if (crystal && block.x <= crystal.x) {
        problems.push(`блок Y на x=${block.x} не правее кристалла`);
      }
    }
  }

  if (levelMeta.id === "forest-3") {
    if (relics !== 1) problems.push("в forest-3 нужна ровно одна реликвия");
    if (countChar(rows, "U") < 1 || countChar(rows, "J") < 1) {
      problems.push("в forest-3 нужна золотая пара U/J");
    }
    if (countChar(rows, "Q") < 1 || countChar(rows, "I") < 1) {
      problems.push("в forest-3 нужна синяя пара Q/I");
    }
  }

  if (levelMeta.id === "forest-4") {
    if (bosses !== 1) problems.push("в forest-4 нужен ровно один Z");

    const boss = findX(rows, "Z")[0];
    const exit = findX(rows, "X")[0];

    if (boss && exit && exit.x <= boss.x) {
      problems.push("финиш X должен быть правее босса Z");
    }

    if (blocks < 1) problems.push("в forest-4 нужен хотя бы один блок Y");
  }

  if (levelMeta.id === "forest-secret") {
    if (
      countChar(rows, "J") + countChar(rows, "I") < 1 ||
      blocks < 1
    ) {
      problems.push("в forest-secret нужны решётки и блоки");
    }
  }

  // Контракт способностей: блок Y нельзя ставить, если «Толчок» недоступен.
  const pushAvailable =
    levelMeta.requiredAbilities.includes("push") ||
    levelMeta.grantsAbility === "push";

  if (blocks > 0 && !pushAvailable) {
    problems.push("блоки Y без доступа к способности «Толчок»");
  }

  return {
    problems,
    stats: { width, height, coins, checkpoints, enemies, blocks }
  };
}

// ---------- сборка ----------

const forest = WORLDS.find(world => world.id === "forest");
const levels = {};
const summary = [];
let failed = false;

for (const levelMeta of forest.levels) {
  const builder = BUILDERS[levelMeta.id];

  if (!builder) {
    console.error(`Нет генератора для ${levelMeta.id}`);
    process.exit(1);
  }

  const rows = builder();
  const { problems, stats } = validateLevel(levelMeta, rows);

  summary.push(
    `${levelMeta.id} «${levelMeta.name}»: ${stats.width}×${stats.height}, ` +
      `монет ${stats.coins}, чекпоинтов ${stats.checkpoints}, ` +
      `врагов ${stats.enemies}, блоков ${stats.blocks}`
  );

  if (problems.length > 0) {
    failed = true;
    console.error(`\n${levelMeta.id}:`);
    for (const problem of problems) {
      console.error(`  - ${problem}`);
    }
  }

  levels[levelMeta.id] = rows;
}

if (failed) {
  console.error("\nПак не собран: исправь замечания выше.");
  process.exit(1);
}

fs.writeFileSync(
  OUT_FILE,
  JSON.stringify({ version: 1, levels }, null, 1),
  "utf8"
);

console.log(summary.join("\n"));
console.log(`\nГотово: ${OUT_FILE} (${Object.keys(levels).length} уровней)`);
