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
import { SETTINGS, TILE } from "../src/core/settings.js";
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

// ---------- пещеры: 120×24, ярусы и вода ----------

const CAVE_WIDTH = 120;
const CAVE_HEIGHT = 24;
const CAVE_GROUND = 20;
const CAVE_WALK = CAVE_GROUND - 1;

function caveMap() {
  return createMap(CAVE_WIDTH, CAVE_HEIGHT);
}

function createWaterMap(width = CAVE_WIDTH, height = CAVE_HEIGHT) {
  return createMap(width, height);
}

function caveGround(grid, x0, x1, top = CAVE_GROUND) {
  rect(grid, x0, top, x1, CAVE_HEIGHT - 1, "G");
}

// Вода живёт в отдельном слое waterGrid: очищаем клетки карты под ней,
// чтобы поверх воды можно было класть монеты, ключи, реликвии и врагов.
function caveWater(
  mapGrid,
  waterGrid,
  x0,
  x1,
  y0 = CAVE_GROUND,
  y1 = CAVE_HEIGHT - 2
) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (mapGrid[y]?.[x] === "G") {
        mapGrid[y][x] = ".";
      }

      if (waterGrid[y]?.[x] !== undefined) {
        waterGrid[y][x] = "~";
      }
    }
  }
}

function caveLadder(grid, x, y0, y1) {
  rect(grid, x, y0, x, y1, "H");
}

function caveCoins(grid, x0, x1, y, step = 1) {
  for (let x = x0; x <= x1; x += step) {
    // Монеты кладём в пустые клетки карты; вода теперь в отдельном слое,
    // поэтому монеты свободно лежат под водой.
    if (grid[y]?.[x] === ".") {
      grid[y][x] = "C";
    }
  }
}

function buildCaves1() {
  const g = caveMap();
  const w = createWaterMap();
  caveGround(g, 0, 119);
  caveWater(g, w, 14, 16);
  caveWater(g, w, 44, 46);
  caveWater(g, w, 74, 76);
  caveWater(g, w, 104, 106);

  // Центральный колодец на четыре яруса.
  rect(g, 22, 16, 34, 16, "G");
  caveLadder(g, 35, 15, 19);
  rect(g, 28, 12, 31, 12, "G");
  rect(g, 33, 12, 50, 12, "G");
  caveLadder(g, 32, 11, 15);
  rect(g, 44, 8, 47, 8, "G");
  rect(g, 49, 8, 58, 8, "G");
  caveLadder(g, 48, 7, 11);
  rect(g, 57, 4, 62, 4, "G");
  caveLadder(g, 56, 3, 7);

  // Правый уступ и верхняя галерея.
  rect(g, 80, 18, 86, 18, "G");
  rect(g, 84, 16, 100, 16, "G");
  caveLadder(g, 87, 9, 15);
  rect(g, 88, 10, 102, 10, "G");

  // Левый уступ.
  rect(g, 4, 18, 10, 18, "G");
  rect(g, 2, 14, 9, 14, "G");
  caveLadder(g, 10, 13, 17);

  // Золотая пара на пути.
  put(g, 66, CAVE_WALK, "U");
  rect(g, 72, 14, 72, 19, "J");

  // Подъёмник.
  put(g, 110, 16, "V");

  // Старт, финиш, чекпоинты.
  put(g, 3, CAVE_WALK, "P");
  put(g, 117, CAVE_WALK, "X");
  put(g, 30, CAVE_WALK, "F");
  put(g, 58, CAVE_WALK, "F");
  put(g, 88, CAVE_WALK, "F");
  put(g, 113, CAVE_WALK, "F");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 26, CAVE_WALK, "E");
  put(g, 40, CAVE_WALK, "E");
  put(g, 54, CAVE_WALK, "E");
  put(g, 84, CAVE_WALK, "E");
  put(g, 96, CAVE_WALK, "E");
  put(g, 50, 11, "T");
  put(g, 69, CAVE_WALK, "%");
  put(g, 92, 15, "%");
  put(g, 52, 7, "%");
  put(g, 60, 3, "E");
  put(g, 36, 6, "^");

  // Монеты: земля, вода и все ярусы.
  caveCoins(g, 5, 12, CAVE_WALK, 2);
  caveCoins(g, 18, 28, CAVE_WALK, 2);
  caveCoins(g, 48, 55, CAVE_WALK, 2);
  caveCoins(g, 78, 84, CAVE_WALK, 2);
  caveCoins(g, 90, 102, CAVE_WALK, 2);
  caveCoins(g, 14, 16, 18, 1);
  caveCoins(g, 24, 34, 15, 2);
  caveCoins(g, 30, 50, 11, 2);
  caveCoins(g, 46, 58, 7, 2);
  caveCoins(g, 58, 62, 3, 2);
  caveCoins(g, 86, 100, 15, 2);
  caveCoins(g, 90, 102, 9, 2);
  caveCoins(g, 14, 16, 21, 1);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves2() {
  const g = caveMap();
  const w = createWaterMap();
  caveGround(g, 0, 119);
  caveWater(g, w, 10, 12);
  caveWater(g, w, 28, 52);
  rect(g, 34, 17, 47, 19, "G");
  caveWater(g, w, 60, 92);
  rect(g, 68, 16, 84, 19, "G");

  // Старт и кристалл плавания на основном пути.
  put(g, 3, CAVE_WALK, "P");
  put(g, 18, CAVE_WALK, "2");
  put(g, 22, CAVE_WALK, "F");
  put(g, 56, CAVE_WALK, "F");
  put(g, 94, CAVE_WALK, "F");

  // Правая башня с верхним финишем.
  rect(g, 96, 16, 110, 16, "G");
  caveLadder(g, 95, 15, 19);
  rect(g, 104, 12, 114, 12, "G");
  caveLadder(g, 103, 11, 15);
  rect(g, 94, 8, 106, 8, "G");
  caveLadder(g, 107, 7, 11);
  rect(g, 106, 4, 118, 4, "G");
  caveLadder(g, 105, 3, 7);
  put(g, 112, 11, "X");
  put(g, 108, 11, "F");

  put(g, 58, 16, "V");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 24, CAVE_WALK, "E");
  put(g, 54, CAVE_WALK, "E");
  put(g, 96, CAVE_WALK, "E");
  put(g, 116, CAVE_WALK, "E");
  put(g, 100, 15, "T");
  put(g, 20, CAVE_WALK, "%");
  put(g, 57, CAVE_WALK, "%");
  put(g, 106, 15, "%");
  put(g, 110, 11, "%");
  put(g, 40, 16, "^");
  put(g, 76, 15, "^");

  // Монеты: земля, затопленные ходы и башня.
  caveCoins(g, 14, 21, CAVE_WALK, 2);
  caveCoins(g, 24, 27, CAVE_WALK, 2);
  caveCoins(g, 53, 58, CAVE_WALK, 2);
  caveCoins(g, 94, 104, CAVE_WALK, 2);
  caveCoins(g, 28, 33, 18, 1);
  caveCoins(g, 48, 52, 18, 1);
  caveCoins(g, 61, 67, 18, 2);
  caveCoins(g, 85, 91, 18, 2);
  caveCoins(g, 68, 84, 15, 3);
  caveCoins(g, 96, 110, 15, 2);
  caveCoins(g, 104, 114, 11, 2);
  caveCoins(g, 94, 106, 7, 2);
  caveCoins(g, 106, 118, 3, 2);
  caveCoins(g, 36, 45, 21, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves3() {
  const g = caveMap();
  const w = createWaterMap();
  caveGround(g, 0, 119);
  caveWater(g, w, 8, 44);

  // Старт на левом берегу, реликвия — на дне озера под водой.
  put(g, 2, CAVE_WALK, "P");
  put(g, 4, CAVE_WALK, "F");
  put(g, 21, 22, "*");

  // Золотая пара перед башней.
  put(g, 48, CAVE_WALK, "U");
  rect(g, 54, 14, 54, 19, "J");
  put(g, 58, CAVE_WALK, "F");

  // Центральный колодец на четыре яруса.
  rect(g, 62, 16, 74, 16, "G");
  caveLadder(g, 75, 15, 19);
  rect(g, 66, 12, 80, 12, "G");
  caveLadder(g, 65, 11, 15);
  rect(g, 71, 8, 86, 8, "G");
  caveLadder(g, 70, 7, 11);
  rect(g, 78, 4, 116, 4, "G");
  caveLadder(g, 77, 3, 7);
  put(g, 70, 15, "F");
  put(g, 84, 3, "F");
  put(g, 114, 3, "X");

  put(g, 102, 16, "V");

  // Враги.
  put(g, 46, CAVE_WALK, "E");
  put(g, 88, CAVE_WALK, "E");
  put(g, 100, CAVE_WALK, "E");
  put(g, 110, CAVE_WALK, "E");
  put(g, 78, 11, "T");
  put(g, 68, 15, "%");
  put(g, 74, 11, "%");
  put(g, 90, 3, "%");
  put(g, 24, 10, "^");
  put(g, 36, 14, "^");

  // Монеты: подводная тропа, берега и ярусы башни.
  caveCoins(g, 10, 24, 21, 2);
  caveCoins(g, 26, 42, 21, 3);
  caveCoins(g, 56, 66, CAVE_WALK, 2);
  caveCoins(g, 80, 96, CAVE_WALK, 2);
  caveCoins(g, 64, 74, 15, 2);
  caveCoins(g, 67, 80, 11, 2);
  caveCoins(g, 72, 86, 7, 2);
  caveCoins(g, 80, 116, 3, 3);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves4() {
  const g = caveMap();
  const w = createWaterMap();
  caveGround(g, 0, 119);
  caveWater(g, w, 15, 34);
  rect(g, 21, 17, 30, 19, "G");

  put(g, 3, CAVE_WALK, "P");
  put(g, 6, CAVE_WALK, "F");
  put(g, 38, CAVE_WALK, "F");

  // Средний ярус.
  rect(g, 42, 16, 56, 16, "G");
  caveLadder(g, 57, 15, 19);
  rect(g, 52, 12, 68, 12, "G");
  caveLadder(g, 51, 11, 15);
  put(g, 50, 15, "F");

  // Верхний уступ слева от арены (не нависает над патрулём босса).
  rect(g, 80, 16, 88, 16, "G");
  caveLadder(g, 79, 15, 19);

  // Верхняя галерея под сводом пещеры.
  rect(g, 88, 8, 102, 8, "G");
  caveLadder(g, 87, 7, 15);

  // Финиш и босс на полу арены.
  put(g, 76, CAVE_WALK, "F");
  put(g, 96, CAVE_WALK, "Z");
  put(g, 110, CAVE_WALK, "X");

  put(g, 70, 16, "V");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 40, CAVE_WALK, "E");
  put(g, 74, CAVE_WALK, "E");
  put(g, 104, CAVE_WALK, "E");
  put(g, 60, 11, "T");
  put(g, 12, CAVE_WALK, "%");
  put(g, 46, 15, "%");
  put(g, 86, 15, "%");
  put(g, 28, 15, "^");
  put(g, 70, 8, "^");

  // Монеты: вводная тропа, затопленная галерея, ярусы и арена.
  caveCoins(g, 5, 13, CAVE_WALK, 2);
  caveCoins(g, 36, 49, CAVE_WALK, 2);
  caveCoins(g, 60, 78, CAVE_WALK, 2);
  caveCoins(g, 100, 108, CAVE_WALK, 2);
  caveCoins(g, 15, 34, 18, 2);
  caveCoins(g, 22, 29, 16, 2);
  caveCoins(g, 44, 56, 15, 2);
  caveCoins(g, 53, 68, 11, 2);
  caveCoins(g, 81, 88, 15, 2);
  caveCoins(g, 89, 101, 7, 2);
  caveCoins(g, 22, 29, 21, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCavesSecret() {
  const g = caveMap();
  const w = createWaterMap();
  caveGround(g, 0, 119);
  caveWater(g, w, 6, 18);
  caveWater(g, w, 40, 58);
  rect(g, 44, 17, 54, 19, "G");

  put(g, 3, CAVE_WALK, "P");
  put(g, 22, CAVE_WALK, "F");
  put(g, 36, CAVE_WALK, "F");
  put(g, 62, CAVE_WALK, "F");

  // Золотая пара на суше, синяя — сразу после подводного хода.
  put(g, 26, CAVE_WALK, "U");
  rect(g, 32, 14, 32, 19, "J");
  put(g, 38, CAVE_WALK, "Q");
  rect(g, 39, 14, 39, 19, "I");

  // Правая башня.
  rect(g, 64, 16, 76, 16, "G");
  caveLadder(g, 63, 15, 19);
  rect(g, 68, 12, 82, 12, "G");
  caveLadder(g, 67, 11, 15);
  rect(g, 76, 8, 90, 8, "G");
  caveLadder(g, 75, 7, 11);
  rect(g, 86, 4, 114, 4, "G");
  caveLadder(g, 85, 3, 7);
  put(g, 72, 11, "F");
  put(g, 112, 3, "X");

  put(g, 104, 16, "V");

  // Враги.
  put(g, 24, CAVE_WALK, "E");
  put(g, 70, 11, "E");
  put(g, 100, 3, "E");
  put(g, 78, 11, "T");
  put(g, 28, CAVE_WALK, "%");
  put(g, 60, CAVE_WALK, "%");
  put(g, 66, 15, "%");
  put(g, 94, 3, "%");
  put(g, 30, 10, "^");
  put(g, 56, 15, "^");

  // Монеты.
  caveCoins(g, 5, 18, CAVE_WALK, 2);
  caveCoins(g, 20, 31, CAVE_WALK, 2);
  caveCoins(g, 34, 39, CAVE_WALK, 2);
  caveCoins(g, 41, 57, 18, 4);
  caveCoins(g, 42, 56, 16, 3);
  caveCoins(g, 60, 76, CAVE_WALK, 2);
  caveCoins(g, 80, 100, CAVE_WALK, 3);
  caveCoins(g, 65, 76, 15, 2);
  caveCoins(g, 69, 82, 11, 2);
  caveCoins(g, 77, 90, 7, 2);
  caveCoins(g, 88, 114, 3, 3);
  caveCoins(g, 42, 57, 21, 2);

  return { rows: toRows(g), water: toRows(w) };
}

// ---------- снега: 120×24, шпили, якоря и падающие плиты ----------

function snowMap() {
  return createMap(CAVE_WIDTH, CAVE_HEIGHT);
}

function snowGround(grid, x0, x1, top = CAVE_GROUND) {
  rect(grid, x0, top, x1, CAVE_HEIGHT - 1, "G");
}

function snowPit(grid, x0, x1) {
  rect(grid, x0, CAVE_GROUND, x1, CAVE_HEIGHT - 1, ".");
}

function snowLevel(grid) {
  const rows = toRows(grid);
  return {
    rows,
    water: rows.map(row => ".".repeat(row.length))
  };
}

function buildSnow1() {
  const g = snowMap();
  snowGround(g, 0, 119);
  snowPit(g, 16, 24);
  snowPit(g, 40, 48);
  snowPit(g, 78, 86);

  // Мостики из падающих платформ L.
  put(g, 19, 19, "L");
  put(g, 22, 19, "L");
  put(g, 43, 19, "L");
  put(g, 46, 19, "L");
  put(g, 81, 19, "L");
  put(g, 84, 19, "L");

  // Центральная башня на четыре яруса.
  rect(g, 58, 16, 70, 16, "G");
  caveLadder(g, 71, 15, 19);
  rect(g, 64, 12, 78, 12, "G");
  caveLadder(g, 63, 11, 15);
  rect(g, 72, 8, 88, 8, "G");
  caveLadder(g, 71, 7, 11);
  rect(g, 84, 4, 112, 4, "G");
  caveLadder(g, 83, 3, 7);

  put(g, 56, 16, "V");

  put(g, 3, CAVE_WALK, "P");
  put(g, 110, 3, "X");
  put(g, 5, CAVE_WALK, "F");
  put(g, 34, CAVE_WALK, "F");
  put(g, 66, 15, "F");
  put(g, 100, 3, "F");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 30, CAVE_WALK, "E");
  put(g, 54, CAVE_WALK, "E");
  put(g, 96, CAVE_WALK, "E");
  put(g, 114, CAVE_WALK, "E");
  put(g, 70, 11, "T");
  put(g, 10, CAVE_WALK, "%");
  put(g, 62, 15, "%");
  put(g, 92, 3, "%");
  put(g, 22, 14, "^");
  put(g, 80, 14, "^");

  // Монеты: земля, пропасти и ярусы.
  caveCoins(g, 5, 13, CAVE_WALK, 2);
  caveCoins(g, 26, 38, CAVE_WALK, 2);
  caveCoins(g, 50, 60, CAVE_WALK, 2);
  caveCoins(g, 88, 110, CAVE_WALK, 2);
  caveCoins(g, 16, 24, 17, 2);
  caveCoins(g, 40, 48, 17, 2);
  caveCoins(g, 60, 70, 15, 2);
  caveCoins(g, 66, 78, 11, 2);
  caveCoins(g, 74, 88, 7, 2);
  caveCoins(g, 86, 110, 3, 2);

  return snowLevel(g);
}

function buildSnow2() {
  const g = snowMap();
  snowGround(g, 0, 119);
  snowPit(g, 26, 32);
  snowPit(g, 46, 52);
  snowPit(g, 61, 65);
  snowPit(g, 78, 84);

  // Якоря над пропастями.
  put(g, 30, 17, "A");
  put(g, 81, 17, "A");
  put(g, 48, 19, "L");
  put(g, 51, 19, "L");
  put(g, 63, 19, "L");

  // Ледяная терраса (крюк поднимает на неё с земли) и верхние галереи.
  // Якорь висит левее террасы, чтобы нить шла мимо её края, а не сквозь G.
  rect(g, 96, 15, 112, 15, "G");
  put(g, 94, 14, "A");
  rect(g, 100, 10, 116, 10, "G");
  caveLadder(g, 99, 9, 14);
  rect(g, 108, 6, 118, 6, "G");
  caveLadder(g, 107, 5, 9);
  rect(g, 88, 18, 92, 18, "G");

  put(g, 3, CAVE_WALK, "P");
  put(g, 16, CAVE_WALK, "3");
  put(g, 114, 5, "X");
  put(g, 5, CAVE_WALK, "F");
  put(g, 36, CAVE_WALK, "F");
  put(g, 68, CAVE_WALK, "F");
  put(g, 100, CAVE_WALK, "F");

  put(g, 86, 16, "V");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 38, CAVE_WALK, "E");
  put(g, 56, CAVE_WALK, "E");
  put(g, 90, CAVE_WALK, "E");
  put(g, 110, CAVE_WALK, "E");
  put(g, 106, 14, "T");
  put(g, 10, CAVE_WALK, "%");
  put(g, 70, CAVE_WALK, "%");
  put(g, 104, 9, "%");
  put(g, 44, 16, "^");
  put(g, 80, 14, "^");

  caveCoins(g, 5, 15, CAVE_WALK, 2);
  caveCoins(g, 33, 45, CAVE_WALK, 2);
  caveCoins(g, 53, 60, CAVE_WALK, 2);
  caveCoins(g, 66, 77, CAVE_WALK, 2);
  caveCoins(g, 86, 110, CAVE_WALK, 2);
  caveCoins(g, 27, 32, 18, 2);
  caveCoins(g, 47, 52, 18, 2);
  caveCoins(g, 62, 65, 18, 1);
  caveCoins(g, 79, 84, 18, 2);
  caveCoins(g, 95, 111, 14, 2);
  caveCoins(g, 101, 115, 9, 2);
  caveCoins(g, 109, 117, 5, 2);

  return snowLevel(g);
}

function buildSnow3() {
  const g = snowMap();
  snowGround(g, 0, 119);
  snowPit(g, 13, 20);
  snowPit(g, 36, 43);
  snowPit(g, 64, 70);
  snowPit(g, 81, 88);

  put(g, 17, 17, "A");
  put(g, 68, 17, "A");
  put(g, 85, 17, "A");
  put(g, 38, 19, "L");
  put(g, 41, 19, "L");
  put(g, 66, 19, "L");

  // Главная башня-шпиль.
  rect(g, 46, 16, 58, 16, "G");
  caveLadder(g, 59, 15, 19);
  rect(g, 50, 12, 62, 12, "G");
  caveLadder(g, 49, 11, 15);
  rect(g, 54, 8, 66, 8, "G");
  caveLadder(g, 53, 7, 11);
  rect(g, 60, 4, 74, 4, "G");
  caveLadder(g, 59, 3, 7);

  // Правая шпиль-сокровищница.
  rect(g, 96, 16, 110, 16, "G");
  caveLadder(g, 95, 15, 19);
  rect(g, 100, 12, 114, 12, "G");
  caveLadder(g, 99, 11, 15);
  rect(g, 104, 8, 118, 8, "G");
  caveLadder(g, 103, 7, 11);

  put(g, 112, 7, "*");
  put(g, 72, 16, "V");

  put(g, 3, CAVE_WALK, "P");
  put(g, 116, 7, "X");
  put(g, 5, CAVE_WALK, "F");
  put(g, 28, CAVE_WALK, "F");
  put(g, 58, 15, "F");
  put(g, 76, CAVE_WALK, "F");
  put(g, 108, 7, "F");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 26, CAVE_WALK, "E");
  put(g, 48, CAVE_WALK, "E");
  put(g, 74, CAVE_WALK, "E");
  put(g, 92, CAVE_WALK, "E");
  put(g, 56, 15, "T");
  put(g, 110, 11, "T");
  put(g, 10, CAVE_WALK, "%");
  put(g, 30, CAVE_WALK, "%");
  put(g, 114, 7, "%");
  put(g, 40, 15, "^");
  put(g, 80, 12, "^");

  caveCoins(g, 4, 12, CAVE_WALK, 2);
  caveCoins(g, 22, 34, CAVE_WALK, 2);
  caveCoins(g, 72, 79, CAVE_WALK, 2);
  caveCoins(g, 90, 118, CAVE_WALK, 2);
  caveCoins(g, 14, 20, 18, 2);
  caveCoins(g, 37, 43, 18, 2);
  caveCoins(g, 64, 70, 18, 2);
  caveCoins(g, 82, 88, 18, 2);
  caveCoins(g, 47, 58, 15, 2);
  caveCoins(g, 55, 66, 7, 2);
  caveCoins(g, 97, 110, 15, 2);
  caveCoins(g, 105, 118, 7, 2);

  return snowLevel(g);
}

function buildSnow4() {
  const g = snowMap();
  snowGround(g, 0, 119);
  snowPit(g, 15, 22);
  snowPit(g, 32, 39);
  snowPit(g, 62, 69);

  put(g, 19, 17, "A");
  put(g, 35, 17, "A");
  put(g, 65, 17, "A");
  put(g, 34, 19, "L");
  put(g, 37, 19, "L");
  put(g, 65, 19, "L");

  // Средний ярус и уступы перед ареной.
  rect(g, 44, 16, 56, 16, "G");
  caveLadder(g, 57, 15, 19);
  rect(g, 50, 12, 60, 12, "G");
  caveLadder(g, 49, 11, 15);
  rect(g, 78, 16, 88, 16, "G");
  caveLadder(g, 77, 15, 19);
  rect(g, 88, 8, 102, 8, "G");
  caveLadder(g, 87, 7, 15);
  rect(g, 9, 18, 13, 18, "G");
  put(g, 49, 14, "A");
  put(g, 84, 14, "A");

  put(g, 58, 16, "V");

  put(g, 3, CAVE_WALK, "P");
  put(g, 112, CAVE_WALK, "X");
  put(g, 7, CAVE_WALK, "F");
  put(g, 27, CAVE_WALK, "F");
  put(g, 48, 15, "F");
  put(g, 74, CAVE_WALK, "F");

  // Враги.
  put(g, 11, CAVE_WALK, "E");
  put(g, 26, CAVE_WALK, "E");
  put(g, 44, CAVE_WALK, "E");
  put(g, 72, CAVE_WALK, "E");
  put(g, 106, CAVE_WALK, "E");
  put(g, 53, 11, "T");
  put(g, 42, CAVE_WALK, "%");
  put(g, 80, 15, "%");
  put(g, 92, 7, "%");
  put(g, 20, 14, "^");
  put(g, 64, 12, "^");

  put(g, 98, CAVE_WALK, "Z");

  caveCoins(g, 5, 13, CAVE_WALK, 2);
  caveCoins(g, 24, 30, CAVE_WALK, 2);
  caveCoins(g, 41, 60, CAVE_WALK, 2);
  caveCoins(g, 71, 108, CAVE_WALK, 2);
  caveCoins(g, 32, 39, 17, 2);
  caveCoins(g, 62, 69, 17, 2);
  caveCoins(g, 9, 13, 17, 2);
  caveCoins(g, 45, 56, 15, 2);
  caveCoins(g, 51, 60, 11, 2);
  caveCoins(g, 79, 88, 15, 2);
  caveCoins(g, 89, 101, 7, 2);

  return snowLevel(g);
}

function buildSnowSecret() {
  const g = snowMap();
  snowGround(g, 0, 119);
  snowPit(g, 12, 19);
  snowPit(g, 30, 37);
  snowPit(g, 48, 55);
  snowPit(g, 68, 74);
  snowPit(g, 84, 91);

  put(g, 16, 17, "A");
  put(g, 52, 17, "A");
  put(g, 88, 17, "A");
  rect(g, 24, 15, 28, 15, "G");
  put(g, 22, 14, "A");
  put(g, 33, 19, "L");
  put(g, 36, 19, "L");
  put(g, 71, 19, "L");

  // Правая башня с финишем наверху.
  rect(g, 98, 16, 112, 16, "G");
  caveLadder(g, 97, 15, 19);
  rect(g, 102, 12, 116, 12, "G");
  caveLadder(g, 101, 11, 15);
  rect(g, 106, 8, 118, 8, "G");
  caveLadder(g, 105, 7, 11);
  rect(g, 108, 4, 118, 4, "G");
  caveLadder(g, 107, 3, 7);

  put(g, 64, 16, "V");

  put(g, 3, CAVE_WALK, "P");
  put(g, 116, 3, "X");
  put(g, 5, CAVE_WALK, "F");
  put(g, 40, CAVE_WALK, "F");
  put(g, 80, CAVE_WALK, "F");
  put(g, 110, 11, "F");

  // Враги.
  put(g, 8, CAVE_WALK, "E");
  put(g, 42, CAVE_WALK, "E");
  put(g, 58, CAVE_WALK, "E");
  put(g, 78, CAVE_WALK, "E");
  put(g, 104, CAVE_WALK, "E");
  put(g, 114, 11, "T");
  put(g, 10, CAVE_WALK, "%");
  put(g, 27, 14, "%");
  put(g, 44, CAVE_WALK, "%");
  put(g, 112, 7, "%");
  put(g, 50, 15, "^");
  put(g, 90, 14, "^");

  caveCoins(g, 4, 11, CAVE_WALK, 2);
  caveCoins(g, 20, 29, CAVE_WALK, 2);
  caveCoins(g, 38, 47, CAVE_WALK, 2);
  caveCoins(g, 56, 67, CAVE_WALK, 2);
  caveCoins(g, 75, 83, CAVE_WALK, 2);
  caveCoins(g, 92, 118, CAVE_WALK, 2);
  caveCoins(g, 12, 19, 18, 2);
  caveCoins(g, 30, 37, 17, 2);
  caveCoins(g, 48, 55, 18, 2);
  caveCoins(g, 68, 74, 17, 2);
  caveCoins(g, 84, 91, 18, 2);
  caveCoins(g, 24, 28, 14, 2);
  caveCoins(g, 99, 112, 15, 2);
  caveCoins(g, 103, 116, 11, 2);
  caveCoins(g, 107, 118, 7, 2);
  caveCoins(g, 109, 118, 3, 2);

  return snowLevel(g);
}

// ---------- небеса: 120×24, острова, планер и вертикальные платформы ----------

function skyMap() {
  return createMap(120, 24);
}

function skyIsland(grid, x0, x1, top, thickness = 3) {
  rect(grid, x0, top, x1, Math.min(23, top + thickness - 1), "G");
}

function skyLevel(grid) {
  const rows = toRows(grid);
  return {
    rows,
    water: rows.map(row => ".".repeat(row.length))
  };
}

function buildSky1() {
  const g = skyMap();
  const walk = 19;

  // Нижние острова: короткие разрывы, которые берутся прыжком.
  skyIsland(g, 0, 14, 20);
  skyIsland(g, 18, 38, 20);
  skyIsland(g, 42, 64, 20);
  skyIsland(g, 69, 92, 20);
  skyIsland(g, 96, 119, 20);

  // Верхние террасы и подъёмники.
  skyIsland(g, 27, 38, 15, 2);
  skyIsland(g, 50, 64, 14, 2);
  skyIsland(g, 78, 92, 8, 2);
  caveLadder(g, 36, 14, 19);
  caveLadder(g, 77, 7, 19);
  put(g, 24, 17, "V");
  put(g, 47, 16, "V");
  put(g, 75, 17, "V");
  put(g, 67, 19, "M");

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 6, walk, "F");
  put(g, 21, walk, "F");
  put(g, 30, 14, "F");
  put(g, 45, walk, "F");
  put(g, 72, walk, "F");

  put(g, 10, walk, "E");
  put(g, 28, walk, "E");
  put(g, 34, walk, "%");
  put(g, 35, 14, "T");
  put(g, 52, walk, "E");
  put(g, 58, walk, "%");
  put(g, 60, 13, "E");
  put(g, 79, walk, "E");
  put(g, 85, walk, "%");
  put(g, 83, 7, "E");
  put(g, 87, 7, "%");
  put(g, 102, walk, "E");
  put(g, 108, walk, "%");

  caveCoins(g, 5, 13, walk, 2);
  caveCoins(g, 23, 33, walk, 2);
  caveCoins(g, 48, 62, walk, 3);
  caveCoins(g, 71, 89, walk, 2);
  caveCoins(g, 100, 114, walk, 2);
  caveCoins(g, 29, 37, 14, 2);
  caveCoins(g, 52, 62, 13, 2);
  caveCoins(g, 80, 90, 7, 2);

  return skyLevel(g);
}

function buildSky2() {
  const g = skyMap();
  const walk = 19;

  skyIsland(g, 0, 16, 20);
  skyIsland(g, 20, 36, 20);
  skyIsland(g, 30, 44, 15, 2);
  skyIsland(g, 52, 72, 20);
  skyIsland(g, 64, 80, 8, 3);
  skyIsland(g, 90, 119, 20);

  // Кристалл планера левее первого подъёмника V.
  put(g, 8, walk, "4");
  put(g, 18, walk, "M");
  put(g, 27, 17, "V");
  put(g, 59, 17, "V");
  put(g, 68, 17, "V");
  caveLadder(g, 63, 7, 19);

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 12, walk, "F");
  put(g, 23, walk, "F");
  put(g, 33, 14, "F");
  put(g, 56, walk, "F");
  put(g, 93, walk, "F");

  put(g, 13, walk, "E");
  put(g, 29, walk, "E");
  put(g, 33, walk, "%");
  put(g, 39, 14, "T");
  put(g, 62, walk, "E");
  put(g, 67, walk, "%");
  put(g, 72, 7, "T");
  put(g, 76, 7, "%");
  put(g, 48, 12, "^");
  put(g, 86, 7, "^");
  put(g, 99, walk, "E");
  put(g, 105, walk, "%");
  put(g, 111, walk, "E");

  caveCoins(g, 5, 14, walk, 2);
  caveCoins(g, 22, 34, walk, 2);
  caveCoins(g, 31, 43, 14, 2);
  caveCoins(g, 53, 71, walk, 2);
  caveCoins(g, 65, 79, 7, 2);
  caveCoins(g, 92, 114, walk, 2);

  return skyLevel(g);
}

function buildSky3() {
  const g = skyMap();
  const walk = 19;

  skyIsland(g, 0, 16, 20);
  skyIsland(g, 20, 34, 20);
  skyIsland(g, 28, 48, 15, 2);
  skyIsland(g, 57, 76, 20);
  skyIsland(g, 56, 63, 8, 2);
  skyIsland(g, 76, 90, 10, 2);
  skyIsland(g, 98, 119, 20);

  put(g, 18, walk, "M");
  put(g, 25, 17, "V");
  put(g, 34, 12, "V");
  put(g, 63, 17, "V");
  caveLadder(g, 60, 7, 19);
  caveLadder(g, 75, 9, 19);

  // Реликвия — на боковом верхнем острове над средней частью.
  put(g, 58, 7, "*");

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 6, walk, "F");
  put(g, 23, walk, "F");
  put(g, 31, 14, "F");
  put(g, 60, walk, "F");
  put(g, 80, 9, "F");

  put(g, 10, walk, "E");
  put(g, 29, walk, "%");
  put(g, 38, 14, "T");
  put(g, 44, 14, "%");
  put(g, 66, walk, "E");
  put(g, 72, walk, "%");
  put(g, 59, 7, "E");
  put(g, 79, 9, "T");
  put(g, 84, 9, "%");
  put(g, 50, 12, "^");
  put(g, 102, walk, "%");
  put(g, 108, walk, "E");

  caveCoins(g, 5, 15, walk, 2);
  caveCoins(g, 22, 32, walk, 2);
  caveCoins(g, 30, 46, 14, 1);
  caveCoins(g, 58, 74, walk, 2);
  caveCoins(g, 62, 63, 7, 1);
  caveCoins(g, 78, 88, 9, 1);
  caveCoins(g, 100, 114, walk, 2);

  return skyLevel(g);
}

function buildSky4() {
  const g = skyMap();
  const walk = 19;

  skyIsland(g, 0, 16, 20);
  skyIsland(g, 20, 36, 20);
  skyIsland(g, 28, 44, 15, 2);
  skyIsland(g, 53, 70, 20);
  skyIsland(g, 62, 78, 8, 3);
  skyIsland(g, 84, 119, 20);

  put(g, 18, walk, "M");
  put(g, 10, 17, "V");
  put(g, 25, 17, "V");
  put(g, 60, 17, "V");
  caveLadder(g, 61, 7, 19);

  put(g, 3, walk, "P");
  put(g, 7, walk, "F");
  put(g, 23, walk, "F");
  put(g, 31, 14, "F");
  put(g, 57, walk, "F");
  put(g, 87, walk, "F");

  put(g, 12, walk, "E");
  put(g, 30, walk, "%");
  put(g, 38, 14, "T");
  put(g, 44, 14, "^");
  put(g, 49, 12, "^");
  put(g, 62, walk, "%");
  put(g, 66, walk, "E");
  put(g, 66, 7, "E");
  put(g, 70, 7, "T");
  put(g, 74, 7, "%");
  put(g, 92, walk, "E");
  put(g, 108, walk, "E");

  put(g, 102, walk, "Z");
  put(g, 116, walk, "X");

  caveCoins(g, 5, 15, walk, 2);
  caveCoins(g, 22, 34, walk, 2);
  caveCoins(g, 30, 42, 14, 1);
  caveCoins(g, 55, 68, walk, 1);
  caveCoins(g, 64, 76, 7, 2);
  caveCoins(g, 86, 114, walk, 1);

  return skyLevel(g);
}

function buildSkySecret() {
  const g = skyMap();
  const walk = 19;

  skyIsland(g, 0, 12, 20);
  skyIsland(g, 17, 28, 20);
  skyIsland(g, 23, 38, 15, 2);
  skyIsland(g, 47, 60, 20);
  skyIsland(g, 48, 62, 8, 3);
  skyIsland(g, 70, 86, 20);
  skyIsland(g, 93, 104, 20);
  skyIsland(g, 108, 119, 20);

  put(g, 14, walk, "M");
  put(g, 22, 17, "V");
  put(g, 55, 17, "V");
  put(g, 98, 17, "V");
  caveLadder(g, 47, 7, 19);
  put(g, 89, walk, "M");
  put(g, 91, walk, "M");

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 20, walk, "F");
  put(g, 26, 14, "F");
  put(g, 50, walk, "F");
  put(g, 96, walk, "F");

  put(g, 10, walk, "E");
  put(g, 25, walk, "%");
  put(g, 31, 14, "T");
  put(g, 35, 14, "^");
  put(g, 54, walk, "%");
  put(g, 58, walk, "E");
  put(g, 52, 7, "T");
  put(g, 57, 7, "%");
  put(g, 78, walk, "%");
  put(g, 82, walk, "E");
  put(g, 66, 12, "^");
  put(g, 100, walk, "%");
  put(g, 103, walk, "E");

  caveCoins(g, 4, 11, walk, 2);
  caveCoins(g, 18, 27, walk, 2);
  caveCoins(g, 25, 37, 14, 2);
  caveCoins(g, 48, 59, walk, 2);
  caveCoins(g, 50, 61, 7, 2);
  caveCoins(g, 71, 85, walk, 2);
  caveCoins(g, 94, 103, walk, 2);
  caveCoins(g, 109, 118, walk, 2);

  return skyLevel(g);
}

// ---------- замок: 120×24, все способности, вода, блоки и якоря ----------

function castleMap() {
  return createMap(120, 24);
}

function castleLevel(grid, water) {
  return { rows: toRows(grid), water: toRows(water) };
}

function castlePit(grid, x0, x1) {
  rect(grid, x0, 20, x1, 23, ".");
}

function buildCastle1() {
  const g = castleMap();
  const w = createWaterMap();
  const walk = 19;

  caveGround(g, 0, 119);
  castlePit(g, 24, 30);
  put(g, 27, 17, "A");
  caveWater(g, w, 40, 43, 20, 22);
  caveWater(g, w, 92, 95, 20, 22);

  rect(g, 70, 14, 86, 15, "G");
  caveLadder(g, 69, 13, 19);
  rect(g, 100, 8, 112, 8, "G");
  caveLadder(g, 99, 7, 19);
  put(g, 48, 17, "V");
  put(g, 41, 19, "M");
  put(g, 52, 19, "Y");
  put(g, 53, 19, "Y");
  put(g, 54, 19, "Y");
  put(g, 58, 19, "Y");
  put(g, 60, 19, "U");
  rect(g, 63, 14, 63, 18, "G");
  put(g, 63, 19, "J");

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 6, walk, "F");
  put(g, 20, walk, "F");
  put(g, 46, walk, "F");
  put(g, 70, 13, "F");

  put(g, 10, walk, "E");
  put(g, 36, walk, "E");
  put(g, 48, walk, "E");
  put(g, 62, walk, "E");
  put(g, 72, 13, "T");
  put(g, 78, 13, "%");
  put(g, 88, walk, "E");
  put(g, 100, walk, "%");
  put(g, 108, walk, "E");
  put(g, 104, 7, "E");
  put(g, 56, 12, "^");
  put(g, 84, 10, "^");

  caveCoins(g, 5, 13, walk, 2);
  caveCoins(g, 32, 38, walk, 2);
  caveCoins(g, 44, 50, walk, 2);
  caveCoins(g, 60, 68, walk, 2);
  caveCoins(g, 72, 84, walk, 2);
  caveCoins(g, 88, 98, walk, 2);
  caveCoins(g, 102, 114, walk, 2);
  caveCoins(g, 72, 84, 13, 2);
  caveCoins(g, 101, 111, 7, 2);
  caveCoins(g, 40, 43, 20, 2);
  caveCoins(g, 92, 95, 20, 2);

  return castleLevel(g, w);
}

function buildCastle2() {
  const g = castleMap();
  const w = createWaterMap();
  const walk = 19;

  caveGround(g, 0, 119);
  castlePit(g, 22, 28);
  put(g, 25, 17, "A");
  castlePit(g, 96, 102);
  put(g, 99, 17, "A");
  caveWater(g, w, 40, 43, 20, 22);

  rect(g, 58, 15, 72, 16, "G");
  caveLadder(g, 57, 14, 19);
  rect(g, 68, 8, 84, 9, "G");
  caveLadder(g, 67, 7, 14);
  castlePit(g, 78, 84);
  put(g, 80, 19, "M");
  put(g, 83, 19, "M");
  put(g, 76, 17, "V");
  put(g, 86, 17, "V");
  put(g, 44, 19, "Q");
  rect(g, 46, 14, 46, 18, "G");
  put(g, 46, 19, "I");
  put(g, 89, 19, "U");
  rect(g, 92, 14, 92, 18, "G");
  put(g, 92, 19, "J");
  put(g, 50, 19, "Y");
  put(g, 51, 19, "Y");
  put(g, 60, 14, "Y");
  put(g, 61, 14, "Y");

  put(g, 3, walk, "P");
  put(g, 114, walk, "X");
  put(g, 6, walk, "F");
  put(g, 18, walk, "F");
  put(g, 62, 14, "F");
  put(g, 72, 7, "F");
  put(g, 90, walk, "F");

  put(g, 10, walk, "E");
  put(g, 36, walk, "E");
  put(g, 38, walk, "%");
  put(g, 48, walk, "E");
  put(g, 64, 14, "T");
  put(g, 70, 14, "%");
  put(g, 80, 7, "E");
  put(g, 84, 7, "T");
  put(g, 88, walk, "E");
  put(g, 106, walk, "%");
  put(g, 110, walk, "E");
  put(g, 52, 12, "^");
  put(g, 78, 12, "^");

  caveCoins(g, 5, 16, walk, 2);
  caveCoins(g, 30, 38, walk, 1);
  caveCoins(g, 44, 48, walk, 1);
  caveCoins(g, 54, 56, walk, 1);
  caveCoins(g, 74, 90, walk, 2);
  caveCoins(g, 104, 112, walk, 1);
  caveCoins(g, 59, 71, 14, 2);
  caveCoins(g, 70, 83, 7, 2);
  caveCoins(g, 40, 43, 20, 2);

  return castleLevel(g, w);
}

function buildCastle3() {
  const g = castleMap();
  const w = createWaterMap();
  const walk = 19;

  caveGround(g, 0, 119);
  castlePit(g, 24, 30);
  put(g, 27, 17, "A");
  caveWater(g, w, 42, 45, 20, 22);

  rect(g, 56, 15, 72, 16, "G");
  caveLadder(g, 55, 14, 19);
  rect(g, 64, 8, 86, 9, "G");
  caveLadder(g, 63, 7, 14);
  put(g, 66, 7, "*");
  put(g, 94, 17, "V");
  put(g, 43, 19, "M");
  put(g, 47, 19, "U");
  rect(g, 50, 14, 50, 18, "G");
  put(g, 50, 19, "J");
  put(g, 51, 19, "E");
  put(g, 52, 19, "Y");
  put(g, 53, 19, "Y");
  put(g, 54, 19, "Y");

  put(g, 3, walk, "P");
  put(g, 116, walk, "X");
  put(g, 6, walk, "F");
  put(g, 20, walk, "F");
  put(g, 48, walk, "F");
  put(g, 58, 14, "F");
  put(g, 70, 7, "F");

  put(g, 10, walk, "E");
  put(g, 36, walk, "E");
  put(g, 60, 14, "T");
  put(g, 68, 14, "%");
  put(g, 72, 7, "E");
  put(g, 80, 7, "%");
  put(g, 92, walk, "E");
  put(g, 102, walk, "%");
  put(g, 112, walk, "E");
  put(g, 57, 12, "^");
  put(g, 82, 12, "^");

  caveCoins(g, 5, 16, walk, 2);
  caveCoins(g, 32, 40, walk, 2);
  caveCoins(g, 46, 50, walk, 2);
  caveCoins(g, 60, 90, walk, 2);
  caveCoins(g, 96, 114, walk, 2);
  caveCoins(g, 57, 71, 14, 2);
  caveCoins(g, 67, 85, 7, 2);
  caveCoins(g, 42, 45, 20, 2);

  return castleLevel(g, w);
}

function buildCastle4() {
  const g = castleMap();
  const w = createWaterMap();
  const walk = 19;

  caveGround(g, 0, 119);
  castlePit(g, 20, 26);
  put(g, 23, 17, "A");
  caveWater(g, w, 34, 37, 20, 22);

  rect(g, 50, 14, 64, 15, "G");
  caveLadder(g, 49, 13, 19);
  rect(g, 66, 8, 80, 9, "G");
  caveLadder(g, 65, 7, 13);
  put(g, 72, 17, "V");
  put(g, 35, 19, "M");
  put(g, 39, 19, "U");
  rect(g, 42, 14, 42, 18, "G");
  put(g, 42, 19, "J");
  put(g, 44, 19, "Y");
  put(g, 45, 19, "Y");
  put(g, 46, 19, "Y");

  put(g, 3, walk, "P");
  put(g, 6, walk, "F");
  put(g, 14, walk, "F");
  put(g, 52, 13, "F");
  put(g, 68, 7, "F");
  put(g, 87, walk, "F");

  put(g, 10, walk, "E");
  put(g, 30, walk, "%");
  put(g, 40, walk, "E");
  put(g, 54, 13, "T");
  put(g, 60, 13, "%");
  put(g, 70, 7, "E");
  put(g, 76, 7, "%");
  put(g, 44, 12, "^");
  put(g, 92, walk, "E");
  put(g, 82, 12, "^");

  put(g, 102, walk, "Z");
  put(g, 116, walk, "X");

  caveCoins(g, 5, 16, walk, 2);
  caveCoins(g, 28, 32, walk, 2);
  caveCoins(g, 39, 43, walk, 2);
  caveCoins(g, 48, 64, walk, 2);
  caveCoins(g, 82, 100, walk, 2);
  caveCoins(g, 104, 114, walk, 2);
  caveCoins(g, 51, 63, 13, 2);
  caveCoins(g, 67, 79, 7, 2);
  caveCoins(g, 34, 37, 20, 2);

  return castleLevel(g, w);
}

function buildCastleSecret() {
  const g = castleMap();
  const w = createWaterMap();
  const walk = 19;

  caveGround(g, 0, 119);
  castlePit(g, 16, 22);
  put(g, 19, 17, "A");
  castlePit(g, 52, 58);
  put(g, 55, 17, "A");
  caveWater(g, w, 30, 33, 20, 22);
  caveWater(g, w, 66, 69, 20, 22);

  rect(g, 74, 14, 88, 15, "G");
  caveLadder(g, 73, 13, 19);
  rect(g, 84, 8, 100, 9, "G");
  caveLadder(g, 83, 7, 13);
  put(g, 106, 17, "V");
  put(g, 31, 19, "M");
  put(g, 67, 19, "M");
  put(g, 43, 19, "U");
  rect(g, 45, 14, 45, 18, "G");
  put(g, 45, 19, "J");
  put(g, 40, 19, "Y");
  put(g, 41, 19, "Y");
  put(g, 42, 19, "Y");

  put(g, 3, walk, "P");
  put(g, 5, walk, "F");
  put(g, 26, walk, "F");
  put(g, 60, walk, "F");
  put(g, 76, 13, "F");
  put(g, 90, 7, "F");

  put(g, 10, walk, "E");
  put(g, 12, walk, "%");
  put(g, 46, walk, "E");
  put(g, 48, walk, "%");
  put(g, 62, walk, "E");
  put(g, 64, walk, "%");
  put(g, 78, 13, "T");
  put(g, 86, 7, "%");
  put(g, 94, 7, "E");
  put(g, 104, walk, "E");
  put(g, 38, 12, "^");
  put(g, 68, 12, "^");

  put(g, 98, 7, "X");

  caveCoins(g, 4, 14, walk, 2);
  caveCoins(g, 24, 29, walk, 2);
  caveCoins(g, 34, 39, walk, 2);
  caveCoins(g, 44, 50, walk, 2);
  caveCoins(g, 60, 72, walk, 2);
  caveCoins(g, 92, 112, walk, 2);
  caveCoins(g, 75, 87, 13, 2);
  caveCoins(g, 85, 99, 7, 2);
  caveCoins(g, 30, 33, 20, 2);
  caveCoins(g, 66, 69, 20, 2);

  return castleLevel(g, w);
}

const BUILDERS = {
  "forest-1": buildForest1,
  "forest-2": buildForest2,
  "forest-3": buildForest3,
  "forest-4": buildForest4,
  "forest-secret": buildForestSecret,
  "caves-1": buildCaves1,
  "caves-2": buildCaves2,
  "caves-3": buildCaves3,
  "caves-4": buildCaves4,
  "caves-secret": buildCavesSecret,
  "snow-1": buildSnow1,
  "snow-2": buildSnow2,
  "snow-3": buildSnow3,
  "snow-4": buildSnow4,
  "snow-secret": buildSnowSecret,
  "sky-1": buildSky1,
  "sky-2": buildSky2,
  "sky-3": buildSky3,
  "sky-4": buildSky4,
  "sky-secret": buildSkySecret,
  "castle-1": buildCastle1,
  "castle-2": buildCastle2,
  "castle-3": buildCastle3,
  "castle-4": buildCastle4,
  "castle-secret": buildCastleSecret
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

function topSurfaceRows(rows) {
  const platforms = new Set(["G", "O", "M", "V"]);
  const result = new Set();

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (!platforms.has(rows[y][x])) {
        continue;
      }

      const above = y > 0 ? rows[y - 1][x] : ".";

      if (above !== "G") {
        result.add(y);
      }
    }
  }

  return [...result];
}

function validateLevel(levelMeta, rows, water) {
  const problems = [];
  const width = rows[0]?.length ?? 0;
  const height = rows.length;
  const isCaves = levelMeta.id.startsWith("caves-");
  const isSnow = levelMeta.id.startsWith("snow-");
  const isSky = levelMeta.id.startsWith("sky-");
  const isCastle = levelMeta.id.startsWith("castle-");
  const waterRows = Array.isArray(water) ? water : [];

  if (rows.some(row => row.length !== width)) {
    problems.push("строки разной длины");
  }

  if (
    waterRows.length !== height ||
    waterRows.some(row => typeof row !== "string" || row.length !== width)
  ) {
    problems.push("слой воды должен быть той же высоты и ширины, что и карта");
  }

  if (countChar(rows, "~") > 0) {
    problems.push("в rows осталась легаси-вода ~ (нужен слой water)");
  }

  if (isCaves || isSnow || isSky || isCastle) {
    if (width !== 120 || height !== 24) {
      problems.push(`размер ${width}×${height}, для пещер, снегов, небес и замка нужно 120×24`);
    }
  } else if (width < 90 || width > 120 || height < 18 || height > 24) {
    problems.push(`размер ${width}×${height} вне 90–120 × 18–24`);
  }

  const check = validateLevelRows(rows, waterRows);

  for (const error of check.errors) {
    problems.push(`ошибка: ${error}`);
  }

  for (const warning of check.warnings) {
    problems.push(`предупреждение: ${warning}`);
  }

  // Небеса проверяем по своему контракту ниже: планер по умолчанию
  // в level-reach доступен, а у леса/пещер/снегов его нет.
  if (
    !isSky &&
    !isFinishReachable(rows, { glide: isCastle }).reachable
  ) {
    problems.push("финиш недостижим");
  }

  // Снега проверяем по реальному одиночному прыжку (~3 клетки), а не по
  // старой щедрой эвристике: высокие террасы должны браться крюком.
  if (
    isSnow &&
    !isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable
  ) {
    problems.push("финиш недостижим при реальном прыжке (подъём выше 2 клеток)");
  }

  if (isSky) {
    const glide =
      levelMeta.requiredAbilities.includes("glide") ||
      levelMeta.grantsAbility === "glide";

    if (!isFinishReachable(rows, { jumpRise: 2, glide }).reachable) {
      problems.push(
        glide
          ? "финиш недостижим даже с планером"
          : "финиш недостижим без планера"
      );
    }

    if (
      levelMeta.id === "sky-1" &&
      !isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable
    ) {
      problems.push("sky-1 должен проходиться без планера");
    }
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
    countChar(rows, "E") +
    countChar(rows, "T") +
    countChar(rows, "^") +
    countChar(rows, "%");
  const blocks = countChar(rows, "Y");
  const crystals = countChar(rows, "1");
  const swimCrystals = countChar(rows, "2");
  const relics = countChar(rows, "*");
  const bosses = countChar(rows, "Z");
  const waters = countChar(waterRows, "~");

  if (isCaves || isSnow || isSky || isCastle) {
    if (checkpoints < 4 || checkpoints > 5) {
      problems.push(`чекпоинтов ${checkpoints}, нужно 4–5`);
    }

    if (levelMeta.kind === "secret") {
      if (coins < 30) {
        problems.push(`монет ${coins}, нужно не меньше 30`);
      }
    } else if (coins < 42 || coins > 65) {
      problems.push(`монет ${coins}, нужно 42–65`);
    }

    if (enemies < 8 || enemies > 14) {
      problems.push(`врагов ${enemies}, нужно 8–14`);
    }
  } else {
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

  if (isCaves) {
    if (blocks > 0) {
      problems.push("в пещерах не должно быть блоков Y");
    }

    if (countChar(rows, "%") < 1) {
      problems.push("нужен хотя бы один прыгун %");
    }

    if (levelMeta.id === "caves-secret" && countChar(rows, "%") < 3) {
      problems.push("в caves-secret нужно минимум 3 прыгуна %");
    }

    const minWater = {
      "caves-1": 12,
      "caves-2": 24,
      "caves-3": 28,
      "caves-4": 18,
      "caves-secret": 24
    }[levelMeta.id] ?? 12;

    if (waters < minWater) {
      problems.push(`воды ${waters}, нужно не меньше ${minWater}`);
    }

    if (levelMeta.id === "caves-2") {
      if (swimCrystals !== 1) {
        problems.push("в caves-2 нужен ровно один кристалл 2");
      }
    } else if (swimCrystals > 0) {
      problems.push(`в ${levelMeta.id} не должно быть кристалла 2`);
    }

    if (levelMeta.id === "caves-3") {
      if (relics !== 1) {
        problems.push("в caves-3 нужна ровно одна реликвия");
      }
    } else if (relics > 0) {
      problems.push(`в ${levelMeta.id} не должно быть реликвии`);
    }

    if (levelMeta.id === "caves-4") {
      if (bosses !== 1) {
        problems.push("в caves-4 нужен ровно один Z");
      }

      const boss = findX(rows, "Z")[0];
      const exit = findX(rows, "X")[0];

      if (boss && exit && exit.x <= boss.x) {
        problems.push("финиш X должен быть правее босса Z");
      }
    } else if (bosses > 0) {
      problems.push(`в ${levelMeta.id} не должно быть босса Z`);
    }

    for (const char of ["P", "F", "X", "Z", "2", "*"]) {
      for (const cell of findX(rows, char)) {
        if (rows[cell.y + 1]?.[cell.x] !== "G") {
          problems.push(`${char} на (${cell.x},${cell.y}) не на земле G`);
        }
      }
    }


  }

  if (isSnow) {
    if (blocks > 0) {
      problems.push("в снегах не должно быть блоков Y");
    }

    if (waters > 0) {
      problems.push("в снегах не должно быть воды");
    }

    if (countChar(rows, "%") < 1) {
      problems.push("нужен хотя бы один прыгун %");
    }

    if (levelMeta.id === "snow-secret" && countChar(rows, "%") < 3) {
      problems.push("в snow-secret нужно минимум 3 прыгуна %");
    }

    if (countChar(rows, "L") < 3) {
      problems.push(`падающих платформ L ${countChar(rows, "L")}, нужно минимум 3`);
    }

    const anchors = countChar(rows, "A");
    const hookCrystals = countChar(rows, "3");

    if (levelMeta.id === "snow-1") {
      if (anchors > 0) problems.push("в snow-1 не должно быть якорей A");
    } else if (levelMeta.id === "snow-secret") {
      if (anchors < 4) problems.push("в snow-secret нужно минимум 4 якоря A");
    } else if (anchors < 3) {
      problems.push(`в ${levelMeta.id} нужно минимум 3 якоря A`);
    }

    if (levelMeta.id === "snow-2") {
      if (hookCrystals !== 1) {
        problems.push("в snow-2 нужен ровно один кристалл 3");
      }

      const crystal = findX(rows, "3")[0];
      const anchorCells = findX(rows, "A");

      if (
        crystal &&
        anchorCells.length > 0 &&
        crystal.x >= Math.min(...anchorCells.map(a => a.x))
      ) {
        problems.push("кристалл 3 должен быть левее первого якоря A");
      }
    } else if (hookCrystals > 0) {
      problems.push(`в ${levelMeta.id} не должно быть кристалла 3`);
    }

    if (levelMeta.id === "snow-3") {
      if (relics !== 1) problems.push("в snow-3 нужна ровно одна реликвия");
    } else if (relics > 0) {
      problems.push(`в ${levelMeta.id} не должно быть реликвии`);
    }

    if (levelMeta.id === "snow-4") {
      if (bosses !== 1) problems.push("в snow-4 нужен ровно один Z");

      const boss = findX(rows, "Z")[0];
      const exit = findX(rows, "X")[0];

      if (boss && exit && exit.x <= boss.x) {
        problems.push("финиш X должен быть правее босса Z");
      }
    } else if (bosses > 0) {
      problems.push(`в ${levelMeta.id} не должно быть босса Z`);
    }

    for (const char of ["P", "F", "X", "Z", "3", "*"]) {
      for (const cell of findX(rows, char)) {
        if (rows[cell.y + 1]?.[cell.x] !== "G") {
          problems.push(`${char} на (${cell.x},${cell.y}) не на земле G`);
        }
      }
    }


  }


  // Общая структура пещер, снегов, небес и замка: ярусы, подъёмники, решётки, запас над боссом.
  if (isCaves || isSnow || isSky || isCastle) {
    const tops = topSurfaceRows(rows);
    const connectors =
      countChar(rows, "H") + countChar(rows, "V") + countChar(rows, "M");

    if (tops.length < 5) {
      problems.push(`ярусов ${tops.length}, нужно минимум 5`);
    }

    if (Math.min(...tops) > 8) {
      problems.push("нет верхних опор на высоте y <= 8");
    }

    if (Math.max(...tops) < 20) {
      problems.push("нет нижних опор на высоте y >= 20");
    }

    if (connectors < 5) {
      problems.push(`вертикальных связок ${connectors}, нужно минимум 5`);
    }

    if (countChar(rows, "V") < 1) {
      problems.push("нужна хотя бы одна вертикальная платформа V");
    }

    if (countChar(rows, "H") < 1) {
      problems.push("нужна хотя бы одна лестница H");
    }

    for (const cell of findX(rows, "V")) {
      let supportY = -1;

      for (let y = cell.y + 1; y < height; y++) {
        if (["G", "O", "M"].includes(rows[y][cell.x])) {
          supportY = y;
          break;
        }
      }

      if (supportY < 0) {
        problems.push(`под V на (${cell.x},${cell.y}) нет опоры`);
        continue;
      }

      const gap =
        supportY * TILE -
        (cell.y * TILE + SETTINGS.movingPlatformVerticalRange);

      if (gap < 0 || gap > 140) {
        problems.push(
          `V на (${cell.x},${cell.y}) недосягаема снизу (зазор ${gap}px)`
        );
      }
    }

    const gateColumns = new Set(
      [...findX(rows, "J"), ...findX(rows, "I")].map(cell => cell.x)
    );

    for (const gx of gateColumns) {
      const ys = [];

      for (let y = 0; y < height; y++) {
        if (rows[y][gx] === "J" || rows[y][gx] === "I") {
          ys.push(y);
        }
      }

      const topY = Math.min(...ys);
      let leak = null;

      for (let y = 0; y < topY && !leak; y++) {
        for (let x = Math.max(0, gx - 5); x <= Math.min(width - 1, gx + 5); x++) {
          if (x !== gx && ["G", "O", "M", "V"].includes(rows[y][x])) {
            leak = `(${x},${y})`;
            break;
          }
        }
      }

      if (leak) {
        problems.push(`решётка x=${gx} обходится платформой ${leak}`);
      }
    }

    for (const boss of findX(rows, "Z")) {
      let ceiling = null;

      for (let y = boss.y - 4; y < boss.y && !ceiling; y++) {
        for (let x = boss.x - 6; x <= boss.x + 2; x++) {
          if (y >= 0 && ["G", "O", "M", "V"].includes(rows[y]?.[x])) {
            ceiling = `(${x},${y})`;
            break;
          }
        }
      }

      if (ceiling) {
        problems.push(`над боссом Z мало места: платформа ${ceiling}`);
      }
    }
  }

  if (isSky) {
    if (blocks > 0) problems.push("в небесах не должно быть блоков Y");
    if (waters > 0) problems.push("в небесах не должно быть воды");

    for (const char of ["A", "1", "2", "3"]) {
      if (countChar(rows, char) > 0) {
        problems.push(`в небесах не должно быть символа ${char}`);
      }
    }

    if (countChar(rows, "%") < 1) {
      problems.push("нужен хотя бы один прыгун %");
    }

    if (levelMeta.id === "sky-secret" && countChar(rows, "%") < 3) {
      problems.push("в sky-secret нужно минимум 3 прыгуна %");
    }

    const vertical = countChar(rows, "V");
    const horizontal = countChar(rows, "M");

    if (vertical < 3) problems.push(`вертикальных платформ V ${vertical}, нужно минимум 3`);
    if (horizontal < 1) problems.push("нужна хотя бы одна горизонтальная платформа M");

    const glideCrystals = countChar(rows, "4");

    if (levelMeta.id === "sky-2") {
      if (glideCrystals !== 1) {
        problems.push("в sky-2 нужен ровно один кристалл 4");
      }

      const crystal = findX(rows, "4")[0];
      const platformsV = findX(rows, "V");

      if (
        crystal &&
        platformsV.length > 0 &&
        crystal.x >= Math.min(...platformsV.map(cell => cell.x))
      ) {
        problems.push("кристалл 4 должен быть левее первого V");
      }
    } else if (glideCrystals > 0) {
      problems.push(`в ${levelMeta.id} не должно быть кристалла 4`);
    }

    if (levelMeta.id === "sky-3") {
      if (relics !== 1) problems.push("в sky-3 нужна ровно одна реликвия");
    } else if (relics > 0) {
      problems.push(`в ${levelMeta.id} не должно быть реликвии`);
    }

    if (levelMeta.id === "sky-4") {
      if (bosses !== 1) problems.push("в sky-4 нужен ровно один Z");

      const boss = findX(rows, "Z")[0];
      const exit = findX(rows, "X")[0];

      if (boss && exit && exit.x <= boss.x) {
        problems.push("финиш X должен быть правее босса Z");
      }
    } else if (bosses > 0) {
      problems.push(`в ${levelMeta.id} не должно быть босса Z`);
    }

    for (const char of ["P", "F", "X", "Z", "4", "*"]) {
      for (const cell of findX(rows, char)) {
        if (rows[cell.y + 1]?.[cell.x] !== "G") {
          problems.push(`${char} на (${cell.x},${cell.y}) не на земле G`);
        }
      }
    }
  }

  if (isCastle) {
    if (waters < 1) problems.push("в замке должна быть вода в слое water");

    for (const char of ["1", "2", "3", "4"]) {
      if (countChar(rows, char) > 0) {
        problems.push(`в замке не должно быть кристалла ${char}`);
      }
    }

    if (countChar(rows, "%") < 1) {
      problems.push("нужен хотя бы один прыгун %");
    }

    if (levelMeta.id === "castle-secret" && countChar(rows, "%") < 3) {
      problems.push("в castle-secret нужно минимум 3 прыгуна %");
    }

    if (countChar(rows, "Y") < 1) {
      problems.push("в замке нужен хотя бы один блок Y");
    }

    if (countChar(rows, "A") < 1) {
      problems.push("в замке нужен хотя бы один якорь A");
    }

    if (countChar(rows, "M") < 1) {
      problems.push("в замке нужна хотя бы одна платформа M");
    }

    const hasGoldPair =
      countChar(rows, "U") >= 1 && countChar(rows, "J") >= 1;
    const hasBluePair =
      countChar(rows, "Q") >= 1 && countChar(rows, "I") >= 1;

    if (!hasGoldPair && !hasBluePair) {
      problems.push("в замке нужна хотя бы одна пара кнопка/решётка");
    }

    for (const cell of findX(rows, "V")) {
      if (
        ["G", "O", "M", "V", "L"].includes(rows[cell.y - 1]?.[cell.x]) ||
        ["G", "O", "M", "V", "L"].includes(rows[cell.y - 2]?.[cell.x])
      ) {
        problems.push(`над V на (${cell.x},${cell.y}) мало места`);
      }
    }

    if (levelMeta.id === "castle-3") {
      if (relics !== 1) problems.push("в castle-3 нужна ровно одна реликвия");
    } else if (relics > 0) {
      problems.push(`в ${levelMeta.id} не должно быть реликвии`);
    }

    if (levelMeta.id === "castle-4") {
      if (bosses !== 1) problems.push("в castle-4 нужен ровно один Z");

      const boss = findX(rows, "Z")[0];
      const exit = findX(rows, "X")[0];

      if (boss && exit && exit.x <= boss.x) {
        problems.push("финиш X должен быть правее босса Z");
      }
    } else if (bosses > 0) {
      problems.push(`в ${levelMeta.id} не должно быть босса Z`);
    }

    for (const char of ["P", "F", "X", "Z", "*"]) {
      for (const cell of findX(rows, char)) {
        if (rows[cell.y + 1]?.[cell.x] !== "G") {
          problems.push(`${char} на (${cell.x},${cell.y}) не на земле G`);
        }
      }
    }

    if (!isFinishReachable(rows, { jumpRise: 2, glide: true }).reachable) {
      problems.push("финиш недостижим даже со всеми способностями");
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
    stats: {
      width,
      height,
      coins,
      checkpoints,
      enemies,
      blocks,
      water: waters,
      falling: countChar(rows, "L"),
      anchors: countChar(rows, "A"),
      skyPlatforms: countChar(rows, "V") + countChar(rows, "M")
    }
  };
}

// ---------- сборка ----------

const packWorlds = ["forest", "caves", "snow", "sky", "castle"].map(id =>
  WORLDS.find(world => world.id === id)
);
const levels = {};
const summary = [];
let failed = false;

for (const world of packWorlds) {
  for (const levelMeta of world.levels) {
    const builder = BUILDERS[levelMeta.id];

    if (!builder) {
      console.error(`Нет генератора для ${levelMeta.id}`);
      process.exit(1);
    }

    const built = builder();
    const rows = Array.isArray(built) ? built : built.rows;
    const water = Array.isArray(built)
      ? rows.map(row => ".".repeat(row.length))
      : built.water;
    const { problems, stats } = validateLevel(levelMeta, rows, water);

    summary.push(
      `${levelMeta.id} «${levelMeta.name}»: ${stats.width}×${stats.height}, ` +
        `монет ${stats.coins}, чекпоинтов ${stats.checkpoints}, ` +
        `врагов ${stats.enemies}, ` +
        (levelMeta.id.startsWith("caves-")
          ? `воды ${stats.water}`
          : levelMeta.id.startsWith("snow-")
            ? `плит ${stats.falling}, якорей ${stats.anchors}`
            : levelMeta.id.startsWith("sky-")
              ? `платформ ${stats.skyPlatforms}`
              : levelMeta.id.startsWith("castle-")
                ? `воды ${stats.water}, блоков ${stats.blocks}, якорей ${stats.anchors}`
                : `блоков ${stats.blocks}`)
    );

    if (problems.length > 0) {
      failed = true;
      console.error(`\n${levelMeta.id}:`);
      for (const problem of problems) {
        console.error(`  - ${problem}`);
      }
    }

    levels[levelMeta.id] = { rows, water };
  }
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
