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
const GROUND = 20;
const WALK = GROUND - 1;
const HEIGHT = 24;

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

function coins(grid, x0, x1, y = WALK, step = 1) {
  for (let x = x0; x <= x1; x += step) {
    if (grid[y]?.[x] === ".") {
      put(grid, x, y, "C");
    }
  }
}

function ladder(grid, x, y0, y1) {
  rect(grid, x, y0, x, y1, "H");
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
  const g = createMap(120);

  ground(g, 0, 30);
  pit(g, 31, 33);
  ground(g, 34, 64);
  pit(g, 65, 67);
  ground(g, 68, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 24, WALK, "F");
  put(g, 50, WALK, "F");
  put(g, 80, WALK, "F");

  // Верхняя тропа над стартом.
  rect(g, 12, 13, 26, 13, "G");
  ladder(g, 11, 12, 19);
  ladder(g, 27, 12, 19);

  // Золотая решётка: нижний путь через кнопку, верхний — по мосту.
  put(g, 37, WALK, "U");
  gateWall(g, 44, "J", 14);
  rect(g, 39, 12, 52, 12, "G");
  ladder(g, 38, 11, 19);
  ladder(g, 53, 11, 19);

  // Синяя решётка и свой верхний обход.
  put(g, 57, WALK, "Q");
  gateWall(g, 61, "I", 14);
  rect(g, 55, 12, 63, 12, "G");
  ladder(g, 54, 11, 19);
  ladder(g, 64, 11, 19);

  // Полка с монетами у финиша.
  rect(g, 86, 13, 100, 13, "G");
  ladder(g, 85, 12, 19);
  ladder(g, 101, 12, 19);

  put(g, 9, WALK, "E");
  put(g, 15, 12, "E");
  put(g, 28, WALK, "E");
  put(g, 46, 11, "T");
  put(g, 58, WALK, "E");
  put(g, 74, WALK, "E");
  put(g, 92, 12, "E");
  put(g, 106, WALK, "E");

  coins(g, 4, 28, WALK, 3);
  coins(g, 36, 56, WALK, 2);
  coins(g, 60, 64, WALK, 1);
  coins(g, 70, 112, WALK, 4);
  coins(g, 13, 25, 12, 2);
  coins(g, 40, 51, 11, 2);
  coins(g, 56, 62, 11, 2);
  coins(g, 87, 99, 12, 2);

  return toRows(g);
}

function buildForest2() {
  const g = createMap(120);

  ground(g, 0, 24);
  pit(g, 25, 27);
  ground(g, 28, 58);
  pit(g, 59, 61);
  ground(g, 62, 88);
  pit(g, 89, 91);
  ground(g, 92, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 22, WALK, "F");
  put(g, 40, WALK, "F");
  put(g, 70, WALK, "F");
  put(g, 100, WALK, "F");

  // Кристалл «Толчок» до всех блоков Y.
  put(g, 12, WALK, "1");

  rect(g, 14, 13, 23, 13, "G");
  ladder(g, 13, 12, 19);
  ladder(g, 23, 12, 19);

  put(g, 34, WALK, "Y");
  put(g, 35, WALK, "Y");
  put(g, 36, WALK, "Y");
  put(g, 50, WALK, "Y");

  put(g, 44, 17, "V");
  rect(g, 38, 11, 50, 11, "G");
  ladder(g, 37, 10, 19);
  ladder(g, 51, 10, 19);

  rect(g, 66, 13, 78, 13, "G");
  ladder(g, 65, 12, 19);
  ladder(g, 79, 12, 19);

  put(g, 10, WALK, "E");
  put(g, 18, 12, "E");
  put(g, 30, WALK, "E");
  put(g, 41, WALK, "E");
  put(g, 46, 10, "T");
  put(g, 64, WALK, "E");
  put(g, 74, 12, "E");
  put(g, 95, WALK, "E");
  put(g, 108, WALK, "E");

  coins(g, 4, 22, WALK, 2);
  coins(g, 30, 56, WALK, 2);
  coins(g, 64, 86, WALK, 2);
  coins(g, 94, 112, WALK, 2);
  coins(g, 15, 22, 12, 2);
  coins(g, 39, 49, 10, 2);
  coins(g, 67, 77, 12, 2);

  return toRows(g);
}

function buildForest3() {
  const g = createMap(120);

  ground(g, 0, 26);
  pit(g, 27, 29);
  ground(g, 30, 60);
  pit(g, 61, 63);
  ground(g, 64, 94);
  pit(g, 95, 97);
  ground(g, 98, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 22, WALK, "F");
  put(g, 46, WALK, "F");
  put(g, 80, WALK, "F");
  put(g, 104, WALK, "F");

  // Золотая решётка с верхним мостом.
  put(g, 36, WALK, "U");
  gateWall(g, 40, "J", 14);
  rect(g, 35, 12, 46, 12, "G");
  ladder(g, 34, 11, 19);
  ladder(g, 47, 11, 19);

  // Синяя решётка со своим обходом.
  put(g, 52, WALK, "Q");
  gateWall(g, 56, "I", 14);
  rect(g, 51, 11, 59, 11, "G");
  ladder(g, 50, 10, 19);
  ladder(g, 60, 10, 19);

  // Реликвия на высокой боковой полке.
  rect(g, 72, 10, 84, 10, "G");
  ladder(g, 71, 9, 19);
  ladder(g, 85, 9, 19);
  put(g, 78, 9, "*");

  put(g, 12, WALK, "E");
  put(g, 44, 11, "E");
  put(g, 54, WALK, "E");
  put(g, 68, WALK, "E");
  put(g, 79, 12, "E");
  put(g, 90, WALK, "E");
  put(g, 106, WALK, "E");

  coins(g, 4, 24, WALK, 2);
  coins(g, 32, 50, WALK, 2);
  coins(g, 58, 60, WALK, 2);
  coins(g, 66, 92, WALK, 3);
  coins(g, 100, 114, WALK, 3);
  coins(g, 36, 45, 11, 2);
  coins(g, 52, 58, 10, 2);
  coins(g, 73, 83, 9, 2);
  coins(g, 73, 83, 12, 3);

  return toRows(g);
}

function buildForest4() {
  const g = createMap(120);

  ground(g, 0, 20);
  pit(g, 21, 23);
  ground(g, 24, 54);
  pit(g, 55, 57);
  ground(g, 58, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 26, WALK, "F");
  put(g, 46, WALK, "F");
  put(g, 62, WALK, "F");
  put(g, 88, WALK, "F");

  rect(g, 10, 13, 18, 13, "G");
  ladder(g, 9, 12, 19);
  ladder(g, 19, 12, 19);

  put(g, 32, WALK, "U");
  gateWall(g, 36, "J", 14);
  rect(g, 29, 12, 43, 12, "G");
  ladder(g, 28, 11, 19);
  ladder(g, 44, 11, 19);

  rect(g, 64, 13, 76, 13, "G");
  ladder(g, 63, 12, 19);
  ladder(g, 77, 12, 19);

  put(g, 70, WALK, "Y");
  put(g, 71, WALK, "Y");
  put(g, 72, WALK, "Y");
  put(g, 80, WALK, "Y");

  put(g, 102, WALK, "Z");

  put(g, 10, WALK, "E");
  put(g, 15, 12, "E");
  put(g, 30, WALK, "E");
  put(g, 40, 11, "T");
  put(g, 50, WALK, "E");
  put(g, 66, WALK, "E");
  put(g, 78, WALK, "E");
  put(g, 92, WALK, "E");

  coins(g, 4, 18, WALK, 2);
  coins(g, 28, 52, WALK, 2);
  coins(g, 60, 86, WALK, 2);
  coins(g, 90, 114, WALK, 2);
  coins(g, 11, 17, 12, 2);
  coins(g, 30, 42, 11, 2);
  coins(g, 65, 75, 12, 2);

  return toRows(g);
}

function buildForestSecret() {
  const g = createMap(120);

  ground(g, 0, 18);
  pit(g, 19, 21);
  ground(g, 22, 50);
  pit(g, 51, 53);
  ground(g, 54, 88);
  pit(g, 89, 91);
  ground(g, 92, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 24, WALK, "F");
  put(g, 56, WALK, "F");
  put(g, 94, WALK, "F");

  rect(g, 10, 13, 16, 13, "G");
  ladder(g, 9, 12, 19);
  ladder(g, 17, 12, 19);

  put(g, 30, WALK, "U");
  gateWall(g, 34, "J", 14);
  rect(g, 27, 12, 41, 12, "G");
  ladder(g, 26, 11, 19);
  ladder(g, 42, 11, 19);

  put(g, 44, WALK, "Y");
  put(g, 45, WALK, "Y");
  put(g, 46, WALK, "Y");

  put(g, 64, WALK, "Q");
  gateWall(g, 68, "I", 14);
  rect(g, 61, 11, 75, 11, "G");
  ladder(g, 60, 10, 19);
  ladder(g, 76, 10, 19);

  put(g, 10, WALK, "E");
  put(g, 14, 12, "E");
  put(g, 28, WALK, "E");
  put(g, 36, 11, "T");
  put(g, 40, WALK, "E");
  put(g, 58, WALK, "E");
  put(g, 72, 10, "E");
  put(g, 100, WALK, "E");

  coins(g, 4, 16, WALK, 2);
  coins(g, 24, 48, WALK, 2);
  coins(g, 56, 86, WALK, 2);
  coins(g, 94, 112, WALK, 2);
  coins(g, 11, 15, 12, 2);
  coins(g, 28, 40, 11, 2);
  coins(g, 62, 74, 10, 2);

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
  const walk = CAVE_WALK;

  caveGround(g, 0, 119);
  caveWater(g, w, 19, 21, CAVE_GROUND, 22);
  caveWater(g, w, 41, 43, CAVE_GROUND, 22);
  caveWater(g, w, 71, 73, CAVE_GROUND, 22);
  caveWater(g, w, 91, 93, CAVE_GROUND, 22);

  rect(g, 8, 13, 17, 13, "G");
  caveLadder(g, 7, 12, 19);
  caveLadder(g, 18, 12, 19);

  rect(g, 26, 17, 30, 17, "G");
  caveLadder(g, 25, 16, 19);
  caveLadder(g, 31, 16, 19);

  rect(g, 48, 8, 60, 8, "G");
  caveLadder(g, 47, 7, 19);
  caveLadder(g, 61, 7, 19);

  rect(g, 66, 11, 70, 11, "G");
  caveLadder(g, 65, 10, 19);

  put(g, 56, 17, "V");

  put(g, 2, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 30, walk, "F");
  put(g, 50, walk, "F");
  put(g, 82, walk, "F");
  put(g, 102, walk, "F");

  put(g, 10, walk, "E");
  put(g, 15, 12, "E");
  put(g, 28, 16, "E");
  put(g, 37, walk, "E");
  put(g, 50, 7, "T");
  put(g, 55, walk, "%");
  put(g, 62, walk, "E");
  put(g, 80, walk, "E");
  put(g, 100, walk, "E");
  put(g, 110, walk, "E");

  caveCoins(g, 4, 15, walk, 2);
  caveCoins(g, 34, 40, walk, 2);
  caveCoins(g, 46, 60, walk, 2);
  caveCoins(g, 76, 88, walk, 2);
  caveCoins(g, 98, 112, walk, 2);
  caveCoins(g, 9, 16, 12, 2);
  caveCoins(g, 26, 30, 16, 2);
  caveCoins(g, 49, 59, 7, 2);
  caveCoins(g, 66, 70, 10, 2);
  caveCoins(g, 19, 21, 20, 2);
  caveCoins(g, 41, 43, 20, 2);
  caveCoins(g, 71, 73, 20, 2);
  caveCoins(g, 91, 93, 20, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves2() {
  const g = caveMap();
  const w = createWaterMap();
  const walk = CAVE_WALK;

  caveGround(g, 0, 119);
  caveWater(g, w, 27, 31, CAVE_GROUND, 22);
  caveWater(g, w, 63, 67, CAVE_GROUND, 22);
  caveWater(g, w, 99, 103, CAVE_GROUND, 22);

  put(g, 8, walk, "2");

  rect(g, 12, 13, 24, 13, "G");
  caveLadder(g, 11, 12, 19);
  caveLadder(g, 25, 12, 19);

  rect(g, 34, 17, 38, 17, "G");
  caveLadder(g, 33, 16, 19);
  caveLadder(g, 39, 16, 19);

  rect(g, 44, 8, 58, 8, "G");
  caveLadder(g, 43, 7, 19);
  caveLadder(g, 59, 7, 19);
  put(g, 50, 17, "V");

  rect(g, 74, 13, 86, 13, "G");
  caveLadder(g, 73, 12, 19);
  caveLadder(g, 87, 12, 19);

  rect(g, 90, 11, 94, 11, "G");
  caveLadder(g, 89, 10, 19);
  caveLadder(g, 95, 10, 19);

  put(g, 2, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 36, walk, "F");
  put(g, 54, walk, "F");
  put(g, 78, walk, "F");
  put(g, 108, walk, "F");

  put(g, 10, walk, "E");
  put(g, 18, 12, "E");
  put(g, 36, 16, "E");
  put(g, 40, walk, "%");
  put(g, 48, 7, "T");
  put(g, 58, walk, "E");
  put(g, 80, 12, "E");
  put(g, 92, 10, "E");
  put(g, 110, walk, "E");
  put(g, 114, walk, "E");

  caveCoins(g, 4, 20, walk, 2);
  caveCoins(g, 34, 56, walk, 2);
  caveCoins(g, 70, 94, walk, 2);
  caveCoins(g, 106, 114, walk, 2);
  caveCoins(g, 13, 23, 12, 2);
  caveCoins(g, 34, 38, 16, 2);
  caveCoins(g, 45, 57, 7, 2);
  caveCoins(g, 75, 85, 12, 2);
  caveCoins(g, 90, 94, 10, 2);
  caveCoins(g, 27, 31, 20, 2);
  caveCoins(g, 63, 67, 21, 2);
  caveCoins(g, 99, 103, 20, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves3() {
  const g = caveMap();
  const w = createWaterMap();
  const walk = CAVE_WALK;

  caveGround(g, 0, 119);
  caveWater(g, w, 19, 23, CAVE_GROUND, 22);
  caveWater(g, w, 49, 53, CAVE_GROUND, 22);
  caveWater(g, w, 79, 83, CAVE_GROUND, 22);

  // Реликвия на подводном постаменте.
  put(g, 51, 22, "G");
  put(g, 51, 21, "*");

  rect(g, 8, 17, 14, 17, "G");
  caveLadder(g, 7, 16, 19);
  caveLadder(g, 15, 16, 19);

  rect(g, 28, 13, 42, 13, "G");
  caveLadder(g, 27, 12, 19);
  caveLadder(g, 43, 12, 19);
  rect(g, 30, 8, 42, 8, "G");
  caveLadder(g, 29, 7, 12);

  rect(g, 56, 17, 60, 17, "G");
  caveLadder(g, 55, 16, 19);
  caveLadder(g, 61, 16, 19);

  rect(g, 64, 11, 76, 11, "G");
  caveLadder(g, 63, 10, 19);
  caveLadder(g, 77, 10, 19);
  put(g, 70, 17, "V");

  rect(g, 88, 8, 104, 8, "G");
  caveLadder(g, 87, 7, 19);
  caveLadder(g, 105, 7, 19);
  put(g, 96, 17, "V");

  put(g, 2, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 32, walk, "F");
  put(g, 58, walk, "F");
  put(g, 86, walk, "F");
  put(g, 106, walk, "F");

  put(g, 10, walk, "E");
  put(g, 11, 16, "E");
  put(g, 34, 12, "E");
  put(g, 38, 7, "T");
  put(g, 44, walk, "%");
  put(g, 58, 16, "E");
  put(g, 70, 10, "E");
  put(g, 86, walk, "T");
  put(g, 92, 7, "%");
  put(g, 98, 7, "E");
  put(g, 110, walk, "E");

  caveCoins(g, 4, 16, walk, 3);
  caveCoins(g, 26, 46, walk, 3);
  caveCoins(g, 56, 76, walk, 3);
  caveCoins(g, 86, 112, walk, 3);
  caveCoins(g, 9, 13, 16, 3);
  caveCoins(g, 29, 41, 12, 3);
  caveCoins(g, 31, 41, 7, 3);
  caveCoins(g, 57, 59, 16, 2);
  caveCoins(g, 65, 75, 10, 3);
  caveCoins(g, 89, 103, 7, 3);
  caveCoins(g, 19, 23, 20, 2);
  caveCoins(g, 49, 53, 20, 2);
  caveCoins(g, 79, 83, 20, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCaves4() {
  const g = caveMap();
  const w = createWaterMap();
  const walk = CAVE_WALK;

  caveGround(g, 0, 119);
  caveWater(g, w, 23, 27, CAVE_GROUND, 22);
  caveWater(g, w, 53, 57, CAVE_GROUND, 22);

  rect(g, 10, 14, 20, 14, "G");
  caveLadder(g, 9, 13, 19);
  caveLadder(g, 21, 13, 19);

  rect(g, 32, 17, 36, 17, "G");
  caveLadder(g, 31, 16, 19);
  caveLadder(g, 37, 16, 19);

  rect(g, 40, 8, 50, 8, "G");
  caveLadder(g, 39, 7, 19);
  caveLadder(g, 51, 7, 19);
  put(g, 44, 17, "V");

  rect(g, 64, 14, 76, 14, "G");
  caveLadder(g, 63, 13, 19);
  caveLadder(g, 77, 13, 19);

  rect(g, 78, 11, 82, 11, "G");
  caveLadder(g, 77, 10, 19);
  caveLadder(g, 83, 10, 19);
  put(g, 72, 17, "V");

  put(g, 2, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 36, walk, "F");
  put(g, 50, walk, "F");
  put(g, 66, walk, "F");
  put(g, 88, walk, "F");

  put(g, 10, walk, "E");
  put(g, 15, 13, "E");
  put(g, 34, 16, "E");
  put(g, 42, 7, "T");
  put(g, 46, walk, "%");
  put(g, 60, walk, "E");
  put(g, 72, 13, "E");
  put(g, 80, 10, "E");
  put(g, 90, walk, "T");
  put(g, 108, walk, "E");

  put(g, 102, walk, "Z");

  caveCoins(g, 4, 18, walk, 2);
  caveCoins(g, 30, 48, walk, 2);
  caveCoins(g, 60, 82, walk, 2);
  caveCoins(g, 86, 112, walk, 2);
  caveCoins(g, 11, 19, 13, 2);
  caveCoins(g, 32, 36, 16, 2);
  caveCoins(g, 41, 49, 7, 2);
  caveCoins(g, 65, 75, 13, 2);
  caveCoins(g, 78, 82, 10, 2);
  caveCoins(g, 23, 27, 20, 2);
  caveCoins(g, 53, 57, 20, 2);

  return { rows: toRows(g), water: toRows(w) };
}

function buildCavesSecret() {
  const g = caveMap();
  const w = createWaterMap();
  const walk = CAVE_WALK;

  caveGround(g, 0, 119);
  caveWater(g, w, 17, 21, CAVE_GROUND, 22);
  caveWater(g, w, 41, 45, CAVE_GROUND, 22);
  caveWater(g, w, 65, 69, CAVE_GROUND, 22);

  rect(g, 8, 13, 14, 13, "G");
  caveLadder(g, 7, 12, 19);
  caveLadder(g, 15, 12, 19);

  rect(g, 26, 17, 30, 17, "G");
  caveLadder(g, 25, 16, 19);
  caveLadder(g, 31, 16, 19);

  rect(g, 28, 8, 38, 8, "G");
  caveLadder(g, 27, 7, 19);
  caveLadder(g, 39, 7, 19);
  put(g, 31, 17, "V");

  rect(g, 48, 13, 62, 13, "G");
  caveLadder(g, 47, 12, 19);
  caveLadder(g, 63, 12, 19);
  put(g, 52, 17, "V");

  rect(g, 72, 11, 76, 11, "G");
  caveLadder(g, 71, 10, 19);
  caveLadder(g, 77, 10, 19);

  put(g, 2, walk, "P");
  put(g, 116, walk, "X");
  put(g, 5, walk, "F");
  put(g, 24, walk, "F");
  put(g, 48, walk, "F");
  put(g, 72, walk, "F");
  put(g, 90, walk, "F");

  put(g, 10, walk, "E");
  put(g, 11, 12, "E");
  put(g, 28, 16, "E");
  put(g, 34, 7, "T");
  put(g, 30, walk, "%");
  put(g, 55, walk, "%");
  put(g, 58, walk, "E");
  put(g, 60, 12, "T");
  put(g, 46, 10, "^");
  put(g, 74, 10, "E");
  put(g, 88, walk, "%");
  put(g, 96, 12, "^");
  put(g, 104, walk, "%");
  put(g, 110, walk, "E");

  caveCoins(g, 4, 14, walk, 2);
  caveCoins(g, 24, 38, walk, 2);
  caveCoins(g, 48, 62, walk, 2);
  caveCoins(g, 72, 112, walk, 2);
  caveCoins(g, 9, 13, 12, 2);
  caveCoins(g, 27, 29, 16, 2);
  caveCoins(g, 29, 37, 7, 2);
  caveCoins(g, 49, 61, 12, 2);
  caveCoins(g, 73, 75, 10, 2);
  caveCoins(g, 17, 21, 20, 2);
  caveCoins(g, 41, 45, 20, 2);
  caveCoins(g, 65, 69, 20, 2);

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
  put(g, 46, 17, "&");
  put(g, 46, 18, "&");
  put(g, 46, 19, "&");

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


// ---------- Грозовой край: тьма, факелы и молнии ----------

function stormMap() {
  return createMap(120, 24);
}

function stormGround(grid, x0, x1) {
  rect(grid, x0, 20, x1, 23, "G");
}

function stormPit(grid, x0, x1) {
  rect(grid, x0, 20, x1, 23, ".");
}

function stormLevel(grid) {
  return { rows: toRows(grid), water: toRows(createWaterMap()) };
}

function countStormChar(grid, char) {
  let count = 0;

  for (const row of grid) {
    for (const cell of row) {
      if (cell === char) {
        count += 1;
      }
    }
  }

  return count;
}

// Добираем монеты до нужного количества по опорным полу/платформам.
function fillStormCoins(grid, target) {
  let count = countStormChar(grid, "C");

  if (count > target) {
    throw new Error(`монет уже ${count}, а нужно ${target}`);
  }

  if (count === target) {
    return;
  }

  const candidates = [];

  for (let y = 19; y >= 1; y--) {
    for (let x = 1; x < 119; x++) {
      if (grid[y][x] === "." && grid[y + 1][x] === "G") {
        candidates.push([x, y]);
      }
    }
  }

  const need = target - count;

  if (candidates.length < need) {
    throw new Error(`не хватает клеток под монеты: ${candidates.length} < ${need}`);
  }

  for (let index = 0; index < need; index++) {
    const pick = Math.floor((index * candidates.length) / need);
    const [x, y] = candidates[pick];

    if (grid[y][x] === ".") {
      grid[y][x] = "C";
    }
  }
}

function buildStorm1() {
  const g = stormMap();
  stormGround(g, 0, 119);
  stormPit(g, 58, 60);

  put(g, 3, 19, "P");
  put(g, 116, 19, "X");
  for (const x of [6, 30, 36, 70, 98]) put(g, x, 19, "F");

  // Низкий тёмный тоннель у входа.
  rect(g, 12, 15, 34, 15, "G");

  // Галерея с факелом наверху.
  rect(g, 42, 14, 56, 14, "G");
  caveLadder(g, 41, 13, 19);
  caveLadder(g, 57, 13, 19);

  // Верхний балкон во второй половине.
  rect(g, 74, 12, 94, 12, "G");
  caveLadder(g, 73, 11, 19);
  caveLadder(g, 95, 11, 19);

  for (const [x, y] of [
    [5, 19],
    [15, 19],
    [21, 19],
    [27, 19],
    [33, 19],
    [39, 19],
    [48, 13],
    [66, 19],
    [78, 11],
    [90, 11],
    [104, 19],
    [111, 19]
  ]) {
    put(g, x, y, "t");
  }

  for (const x of [18, 19, 68, 69, 83, 84]) put(g, x, 19, "S");

  for (const [x, y] of [
    [10, 19],
    [24, 19],
    [38, 19],
    [44, 13],
    [52, 13],
    [64, 19],
    [72, 19],
    [86, 11],
    [106, 19]
  ]) {
    put(g, x, y, "E");
  }

  put(g, 27, 11, "T");

  caveCoins(g, 4, 10, 19, 3);
  caveCoins(g, 13, 34, 19, 4);
  caveCoins(g, 43, 55, 13, 2);
  caveCoins(g, 63, 70, 19, 2);
  caveCoins(g, 75, 93, 11, 3);
  caveCoins(g, 100, 115, 19, 3);
  fillStormCoins(g, 47);

  return stormLevel(g);
}

function buildStorm2() {
  const g = stormMap();

  for (const [x0, x1] of [
    [0, 19],
    [23, 39],
    [43, 59],
    [63, 79],
    [83, 101],
    [105, 119]
  ]) {
    stormGround(g, x0, x1);
  }

  for (const [x0, x1] of [
    [20, 22],
    [40, 42],
    [60, 62],
    [80, 82],
    [102, 104]
  ]) {
    stormPit(g, x0, x1);
  }

  put(g, 3, 19, "P");
  put(g, 116, 19, "X");
  for (const x of [8, 28, 50, 66, 88]) put(g, x, 19, "F");

  // Маяки на островах: площадки с факелами и лестницами.
  rect(g, 26, 14, 36, 14, "G");
  caveLadder(g, 25, 13, 19);
  caveLadder(g, 37, 13, 19);

  rect(g, 46, 15, 56, 15, "G");
  caveLadder(g, 45, 14, 19);
  caveLadder(g, 57, 14, 19);

  rect(g, 66, 16, 76, 16, "G");
  caveLadder(g, 65, 15, 19);
  caveLadder(g, 77, 15, 19);

  rect(g, 86, 13, 98, 13, "G");
  caveLadder(g, 85, 12, 19);
  caveLadder(g, 99, 12, 19);

  for (const [x, y] of [
    [6, 19],
    [16, 19],
    [26, 19],
    [31, 13],
    [44, 19],
    [51, 14],
    [58, 19],
    [64, 19],
    [71, 15],
    [78, 19],
    [84, 19],
    [92, 12],
    [100, 19],
    [108, 19],
    [112, 19]
  ]) {
    put(g, x, y, "t");
  }

  for (const x of [12, 13, 33, 34, 53, 54, 69, 70, 95, 96]) {
    put(g, x, 19, "S");
  }

  for (const [x, y] of [
    [10, 19],
    [29, 13],
    [36, 19],
    [47, 19],
    [54, 14],
    [67, 19],
    [74, 15],
    [87, 19],
    [94, 12],
    [106, 19],
    [110, 19]
  ]) {
    put(g, x, y, "E");
  }

  put(g, 48, 12, "T");

  caveCoins(g, 4, 18, 19, 3);
  caveCoins(g, 27, 35, 13, 2);
  caveCoins(g, 24, 39, 19, 3);
  caveCoins(g, 47, 55, 14, 2);
  caveCoins(g, 44, 59, 19, 3);
  caveCoins(g, 67, 75, 15, 2);
  caveCoins(g, 64, 79, 19, 3);
  caveCoins(g, 87, 97, 12, 2);
  caveCoins(g, 84, 100, 19, 3);
  caveCoins(g, 106, 115, 19, 2);
  fillStormCoins(g, 61);

  return stormLevel(g);
}

function buildStorm3() {
  const g = stormMap();
  stormGround(g, 0, 119);
  stormPit(g, 40, 42);
  stormPit(g, 80, 82);

  put(g, 3, 19, "P");
  put(g, 116, 19, "X");
  for (const x of [8, 30, 54, 72, 96]) put(g, x, 19, "F");

  // Тёмная башня: три яруса с лестницами, реликвия наверху.
  rect(g, 8, 15, 26, 15, "G");
  caveLadder(g, 7, 14, 19);

  rect(g, 14, 10, 32, 10, "G");
  caveLadder(g, 25, 9, 14);

  rect(g, 8, 5, 22, 5, "G");
  caveLadder(g, 23, 4, 9);
  put(g, 15, 4, "*");

  for (const [x, y] of [
    [5, 19],
    [28, 19],
    [36, 19],
    [48, 19],
    [60, 19],
    [68, 19],
    [76, 19],
    [88, 19],
    [100, 19],
    [110, 19],
    [12, 14],
    [22, 14],
    [18, 9],
    [29, 9],
    [10, 4],
    [20, 4]
  ]) {
    put(g, x, y, "t");
  }

  for (const x of [20, 21, 56, 57, 92, 93]) put(g, x, 19, "S");

  for (const [x, y] of [
    [14, 19],
    [32, 19],
    [50, 19],
    [64, 19],
    [70, 19],
    [86, 19],
    [104, 19]
  ]) {
    put(g, x, y, "E");
  }

  put(g, 16, 14, "T");
  put(g, 20, 9, "T");
  put(g, 13, 4, "^");

  caveCoins(g, 5, 35, 19, 4);
  caveCoins(g, 10, 24, 14, 2);
  caveCoins(g, 15, 31, 9, 2);
  caveCoins(g, 9, 21, 4, 2);
  caveCoins(g, 44, 76, 19, 4);
  caveCoins(g, 86, 114, 19, 4);
  fillStormCoins(g, 54);

  return stormLevel(g);
}

function buildStorm4() {
  const g = stormMap();
  stormGround(g, 0, 119);
  stormPit(g, 40, 42);
  stormPit(g, 68, 70);

  put(g, 3, 19, "P");
  put(g, 116, 19, "X");
  for (const x of [8, 31, 52, 74, 86]) put(g, x, 19, "F");

  rect(g, 24, 15, 36, 15, "G");
  caveLadder(g, 23, 14, 19);
  caveLadder(g, 37, 14, 19);

  rect(g, 48, 13, 62, 13, "G");
  caveLadder(g, 47, 12, 19);
  caveLadder(g, 63, 12, 19);

  rect(g, 74, 15, 84, 15, "G");
  caveLadder(g, 73, 14, 19);
  caveLadder(g, 85, 14, 19);

  for (const [x, y] of [
    [6, 19],
    [15, 19],
    [21, 19],
    [38, 19],
    [46, 19],
    [65, 19],
    [72, 19],
    [27, 14],
    [33, 14],
    [51, 12],
    [59, 12],
    [77, 14],
    [82, 14],
    [90, 19],
    [95, 19],
    [99, 19],
    [106, 19],
    [110, 19],
    [113, 19]
  ]) {
    put(g, x, y, "t");
  }

  for (const x of [18, 19, 56, 57, 79, 80]) put(g, x, 19, "S");

  for (const [x, y] of [
    [11, 19],
    [29, 14],
    [34, 19],
    [50, 19],
    [55, 12],
    [60, 19],
    [76, 19],
    [80, 14],
    [83, 19]
  ]) {
    put(g, x, y, "E");
  }

  put(g, 102, 19, "Z");

  caveCoins(g, 4, 38, 19, 3);
  caveCoins(g, 25, 35, 14, 2);
  caveCoins(g, 44, 66, 19, 3);
  caveCoins(g, 49, 61, 12, 2);
  caveCoins(g, 72, 84, 19, 2);
  caveCoins(g, 75, 83, 14, 2);
  caveCoins(g, 88, 114, 19, 3);
  fillStormCoins(g, 54);

  return stormLevel(g);
}

function buildStormSecret() {
  const g = stormMap();
  stormGround(g, 0, 119);
  for (const [x0, x1] of [
    [28, 30],
    [54, 56],
    [84, 86]
  ]) {
    stormPit(g, x0, x1);
  }

  put(g, 3, 19, "P");
  put(g, 116, 19, "X");
  for (const x of [8, 26, 42, 62, 98]) put(g, x, 19, "F");

  rect(g, 12, 15, 24, 15, "G");

  rect(g, 34, 14, 46, 14, "G");
  caveLadder(g, 33, 13, 19);
  caveLadder(g, 47, 13, 19);

  rect(g, 60, 11, 72, 11, "G");
  caveLadder(g, 59, 10, 19);
  caveLadder(g, 73, 10, 19);

  rect(g, 90, 13, 106, 13, "G");
  caveLadder(g, 89, 12, 19);
  caveLadder(g, 107, 12, 19);

  for (const [x, y] of [
    [5, 19],
    [15, 19],
    [19, 19],
    [23, 19],
    [32, 19],
    [39, 13],
    [48, 19],
    [58, 19],
    [63, 10],
    [70, 10],
    [66, 19],
    [76, 19],
    [82, 19],
    [88, 19],
    [94, 12],
    [102, 12],
    [108, 19],
    [112, 19]
  ]) {
    put(g, x, y, "t");
  }

  for (const x of [20, 21, 50, 51, 64, 65, 79, 80]) {
    put(g, x, 19, "S");
  }

  for (const [x, y] of [
    [10, 19],
    [17, 19],
    [37, 13],
    [44, 13],
    [45, 19],
    [61, 19],
    [68, 19],
    [75, 19],
    [105, 19],
    [110, 19]
  ]) {
    put(g, x, y, "E");
  }

  put(g, 67, 10, "T");
  put(g, 100, 12, "^");

  caveCoins(g, 4, 27, 19, 3);
  caveCoins(g, 13, 24, 19, 2);
  caveCoins(g, 35, 45, 13, 2);
  caveCoins(g, 31, 53, 19, 3);
  caveCoins(g, 61, 71, 10, 2);
  caveCoins(g, 57, 83, 19, 3);
  caveCoins(g, 91, 105, 12, 2);
  caveCoins(g, 87, 115, 19, 3);
  fillStormCoins(g, 66);

  return stormLevel(g);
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
  "castle-secret": buildCastleSecret,
  "storm-1": buildStorm1,
  "storm-2": buildStorm2,
  "storm-3": buildStorm3,
  "storm-4": buildStorm4,
  "storm-secret": buildStormSecret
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
  const isForest = levelMeta.id.startsWith("forest-");
  const isCaves = levelMeta.id.startsWith("caves-");
  const isSnow = levelMeta.id.startsWith("snow-");
  const isSky = levelMeta.id.startsWith("sky-");
  const isCastle = levelMeta.id.startsWith("castle-");
  const isStorm = levelMeta.id.startsWith("storm-");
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

  if (isForest || isCaves || isSnow || isSky || isCastle || isStorm) {
    if (width !== 120 || height !== 24) {
      problems.push(`размер ${width}×${height}, для пещер, снегов, небес, замка и грозы нужно 120×24`);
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
    !isFinishReachable(rows, { glide: isCastle || isStorm }).reachable
  ) {
    problems.push("финиш недостижим");
  }

  // Снега проверяем по реальному одиночному прыжку (~3 клетки), а не по
  // старой щедрой эвристике: высокие террасы должны браться крюком.
  if (
    (isSnow || isForest) &&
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

  if (isCaves || isSnow || isSky || isCastle || isStorm) {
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


  if (isStorm) {
    if (blocks > 0) problems.push("в грозовом крае не должно быть блоков Y");
    if (waters > 0) problems.push("в грозовом крае не должно быть воды");
    for (const char of ["1", "2", "3", "4"]) {
      if (countChar(rows, char) > 0) {
        problems.push(`в грозовом крае не должно быть кристалла ${char}`);
      }
    }

    const torches = findX(rows, "t");
    const minTorches = levelMeta.kind === "secret" ? 6 : 8;

    if (torches.length < minTorches) {
      problems.push(`факелов ${torches.length}, нужно минимум ${minTorches}`);
    }

    for (const torch of torches) {
      if (rows[torch.y + 1]?.[torch.x] !== "G") {
        problems.push(`факел t на (${torch.x},${torch.y}) не на земле G`);
      }
    }

    for (const marker of ["P", "F", "X"]) {
      for (const cell of findX(rows, marker)) {
        if (
          !torches.some(
            torch =>
              Math.abs(torch.x - cell.x) <= 10 &&
              Math.abs(torch.y - cell.y) <= 2
          )
        ) {
          problems.push(
            `рядом с ${marker} на (${cell.x},${cell.y}) нет факела t`
          );
        }
      }
    }

    if (countChar(rows, "H") < 2) {
      problems.push("в грозовом уровне нужны лестницы и верхние ярусы");
    }

    const highGround = rows.slice(0, 19).join("").split("G").length - 1;
    if (highGround < 20) {
      problems.push("в грозовом уровне мало верхних площадок");
    }

    if (levelMeta.id === "storm-3") {
      if (relics !== 1) problems.push("в storm-3 нужна ровно одна реликвия");
      const relic = findX(rows, "*")[0];
      if (relic && relic.y > 8) {
        problems.push("реликвия storm-3 должна быть на верхнем ярусе");
      }
    } else if (relics > 0) {
      problems.push(`в ${levelMeta.id} не должно быть реликвии`);
    }

    if (levelMeta.id === "storm-4") {
      if (bosses !== 1) problems.push("в storm-4 нужен ровно один Z");
      const boss = findX(rows, "Z")[0];
      const exit = findX(rows, "X")[0];
      if (boss && exit && exit.x <= boss.x) {
        problems.push("финиш X должен быть правее босса Z");
      }
      if (boss) {
        const arenaTorches = torches.filter(
          torch =>
            Math.abs(torch.x - boss.x) <= 12 &&
            Math.abs(torch.y - boss.y) <= 2
        );
        if (arenaTorches.length < 4) {
          problems.push("в арене storm-4 нужно минимум 4 факела рядом с боссом");
        }
        if (
          !arenaTorches.some(torch => torch.x < boss.x) ||
          !arenaTorches.some(torch => torch.x > boss.x)
        ) {
          problems.push("факелы арены storm-4 должны быть с обеих сторон босса");
        }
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
      torches: countChar(rows, "t"),
      skyPlatforms: countChar(rows, "V") + countChar(rows, "M")
    }
  };
}

// ---------- сборка ----------

const packWorlds = ["forest", "caves", "snow", "sky", "castle", "storm"].map(id =>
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
                : levelMeta.id.startsWith("storm-")
                  ? `факелов ${stats.torches}`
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
