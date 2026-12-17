// ============================================
// СБОРКА КЛАССИЧЕСКИХ УРОВНЕЙ 1–8 (120×24, ЛАБИРИНТЫ)
// ============================================
// Детерминированный генератор: строит карты, проверяет формат,
// достижимость без способностей Большого мира и записывает
// src/data/levels/level1..8.js.

import fs from "node:fs";
import path from "node:path";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

const W = 120;
const H = 24;
const GROUND = 20;
const WALK = 19;

function createMap() {
  return Array.from({ length: H }, () => new Array(W).fill("."));
}

function put(grid, x, y, char) {
  if (!grid[y] || x < 0 || x >= W || y < 0 || y >= H) {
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
  rect(grid, x0, GROUND, x1, H - 1, "G");
}

function pit(grid, x0, x1) {
  rect(grid, x0, GROUND, x1, H - 1, ".");
}

function platform(grid, x0, x1, y, thickness = 1) {
  rect(grid, x0, y, x1, Math.min(H - 1, y + thickness - 1), "G");
}

function ladder(grid, x, y0, y1) {
  rect(grid, x, y0, x, y1, "H");
}

function coins(grid, x0, x1, y, step = 1) {
  for (let x = x0; x <= x1; x += step) {
    if (grid[y]?.[x] === ".") {
      grid[y][x] = "C";
    }
  }
}

function toRows(grid) {
  return grid.map(row => row.join(""));
}

function gateWall(grid, x, gateChar, top = 14) {
  rect(grid, x, top, x, WALK - 1, "G");
  put(grid, x, WALK, gateChar);
}

function doorWall(grid, x, top = 14) {
  rect(grid, x, top, x, WALK - 2, "G");
  put(grid, x, WALK, "D");
}

function spikes(grid, x0, x1) {
  rect(grid, x0, WALK, x1, WALK, "S");
}

// ---------- уровень 1: Зелёные холмы ----------

function buildLevel1() {
  const g = createMap();
  ground(g, 0, 16);
  pit(g, 17, 19);
  ground(g, 20, 36);
  pit(g, 37, 39);
  ground(g, 40, 80);
  pit(g, 81, 83);
  ground(g, 84, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 25, WALK, "F");
  put(g, 44, WALK, "F");
  put(g, 86, WALK, "F");

  // Верхняя тропа над стартом.
  platform(g, 24, 34, 17, 2);
  ladder(g, 23, 16, 19);
  ladder(g, 35, 16, 19);

  // Золотая решётка: нижний путь через кнопку, верхний — по мосту.
  put(g, 54, WALK, "U");
  gateWall(g, 58, "J", 14);
  platform(g, 49, 68, 13, 1);
  ladder(g, 48, 12, 19);
  ladder(g, 67, 12, 19);

  // Батут и верхняя полка с монетами.
  put(g, 88, WALK, "B");
  platform(g, 86, 100, 13, 1);
  ladder(g, 85, 12, 19);
  ladder(g, 101, 12, 19);

  put(g, 9, WALK, "E");
  put(g, 28, WALK, "E");
  put(g, 46, WALK, "E");
  put(g, 66, WALK, "E");
  put(g, 90, WALK, "E");
  put(g, 104, WALK, "E");

  coins(g, 4, 12, WALK, 2);
  coins(g, 22, 34, WALK, 2);
  coins(g, 42, 56, WALK, 2);
  coins(g, 60, 74, WALK, 2);
  coins(g, 86, 112, WALK, 2);
  coins(g, 25, 33, 16, 2);
  coins(g, 50, 66, 12, 2);
  coins(g, 87, 99, 12, 2);

  return g;
}

// ---------- уровень 2: Шипастая тропа ----------

function buildLevel2() {
  const g = createMap();
  ground(g, 0, 15);
  pit(g, 16, 18);
  ground(g, 19, 34);
  pit(g, 35, 37);
  ground(g, 38, 60);
  pit(g, 61, 63);
  ground(g, 64, 88);
  pit(g, 89, 91);
  ground(g, 92, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 4, WALK, "F");
  put(g, 21, WALK, "F");
  put(g, 44, WALK, "F");
  put(g, 72, WALK, "F");
  put(g, 95, WALK, "F");

  spikes(g, 10, 12);
  spikes(g, 27, 29);
  spikes(g, 47, 49);
  spikes(g, 100, 102);

  // Верхние обходы шипов.
  platform(g, 22, 34, 14, 2);
  ladder(g, 21, 13, 19);
  ladder(g, 35, 13, 19);

  platform(g, 42, 54, 14, 2);
  ladder(g, 41, 13, 19);
  ladder(g, 55, 13, 19);

  // Хрупкий мост через пропасть.
  put(g, 62, WALK, "+");

  // Батут и высокая полка.
  put(g, 75, WALK, "B");
  platform(g, 68, 82, 11, 1);
  ladder(g, 67, 10, 19);
  ladder(g, 83, 10, 19);

  put(g, 7, WALK, "E");
  put(g, 26, 13, "E");
  put(g, 40, WALK, "E");
  put(g, 48, 13, "E");
  put(g, 70, WALK, "E");
  put(g, 80, WALK, "E");
  put(g, 106, WALK, "E");

  coins(g, 5, 8, WALK, 1);
  coins(g, 24, 38, WALK, 2);
  coins(g, 42, 58, WALK, 2);
  coins(g, 66, 76, WALK, 2);
  coins(g, 84, 98, WALK, 2);
  coins(g, 104, 112, WALK, 2);
  coins(g, 23, 33, 13, 2);
  coins(g, 43, 53, 13, 2);
  coins(g, 69, 81, 10, 2);

  return g;
}

// ---------- уровень 3: Ключ и платформа ----------

function buildLevel3() {
  const g = createMap();
  ground(g, 0, 43);
  pit(g, 44, 48);
  ground(g, 49, 70);
  pit(g, 71, 75);
  ground(g, 76, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 20, WALK, "F");
  put(g, 52, WALK, "F");
  put(g, 84, WALK, "F");

  // Ключ на верхней террасе перед дверью.
  platform(g, 11, 24, 14, 2);
  ladder(g, 10, 13, 19);
  ladder(g, 25, 13, 19);
  put(g, 22, 13, "K");

  // Дверь-башня и верхний обход.
  doorWall(g, 32, 14);
  platform(g, 27, 41, 11, 1);
  ladder(g, 26, 10, 19);
  ladder(g, 40, 10, 19);

  // Горизонтальная платформа через пропасть.
  put(g, 46, WALK, "M");

  // Секрет за разрушаемыми блоками.
  platform(g, 54, 64, 14, 2);
  ladder(g, 53, 13, 19);
  ladder(g, 65, 13, 19);
  rect(g, 58, 12, 60, 12, "R");
  coins(g, 58, 60, 11, 1);

  // Падающие плиты и верхний мост над второй пропастью.
  put(g, 72, WALK, "L");
  put(g, 74, WALK, "L");
  platform(g, 64, 80, 12, 1);
  ladder(g, 63, 11, 19);
  ladder(g, 81, 11, 19);

  put(g, 88, WALK, "?");
  rect(g, 92, 14, 92, 18, "G");
  put(g, 92, WALK, "!");

  put(g, 7, WALK, "E");
  put(g, 16, 13, "E");
  put(g, 36, WALK, "E");
  put(g, 55, WALK, "E");
  put(g, 68, WALK, "E");
  put(g, 94, WALK, "E");
  put(g, 106, WALK, "E");

  coins(g, 4, 16, WALK, 2);
  coins(g, 12, 22, 13, 2);
  coins(g, 28, 40, 10, 2);
  coins(g, 30, 42, WALK, 2);
  coins(g, 50, 62, WALK, 2);
  coins(g, 55, 63, 13, 2);
  coins(g, 66, 78, WALK, 2);
  coins(g, 78, 108, WALK, 2);
  coins(g, 66, 78, 11, 2);

  return g;
}

// ---------- уровень 4: Стрелок в пещере ----------

function buildLevel4() {
  const g = createMap();
  ground(g, 0, 18);
  pit(g, 19, 22);
  ground(g, 23, 44);
  pit(g, 45, 49);
  ground(g, 50, 76);
  pit(g, 77, 80);
  ground(g, 81, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 6, WALK, "F");
  put(g, 26, WALK, "F");
  put(g, 54, WALK, "F");
  put(g, 70, WALK, "F");
  put(g, 86, WALK, "F");

  spikes(g, 12, 14);
  spikes(g, 36, 38);
  spikes(g, 58, 60);
  spikes(g, 98, 100);

  // Верхняя галерея над стартом.
  platform(g, 8, 18, 13, 2);
  ladder(g, 7, 12, 19);
  ladder(g, 17, 12, 19);

  // Галерея с подъёмником и стрелками.
  platform(g, 25, 43, 13, 2);
  ladder(g, 24, 12, 19);
  ladder(g, 42, 12, 19);
  put(g, 32, 17, "V");

  // Падающий мост.
  put(g, 46, WALK, "L");
  put(g, 48, WALK, "L");

  // Средняя галерея и секретная полка для двойного прыжка.
  platform(g, 52, 64, 13, 2);
  ladder(g, 51, 12, 19);
  ladder(g, 65, 12, 19);
  platform(g, 66, 70, 10, 1);
  coins(g, 67, 69, 9, 1);

  put(g, 70, WALK, "B");
  platform(g, 85, 98, 13, 2);
  ladder(g, 84, 12, 19);
  ladder(g, 99, 12, 19);

  put(g, 17, WALK, "E");
  put(g, 15, 12, "T");
  put(g, 34, WALK, "E");
  put(g, 38, 12, "T");
  put(g, 56, WALK, "T");
  put(g, 59, 12, "T");
  put(g, 66, WALK, "E");
  put(g, 88, WALK, "N");
  put(g, 92, 12, "T");
  put(g, 104, WALK, "E");

  coins(g, 4, 10, WALK, 2);
  coins(g, 24, 40, WALK, 2);
  coins(g, 52, 74, WALK, 2);
  coins(g, 82, 112, WALK, 2);
  coins(g, 9, 17, 12, 2);
  coins(g, 26, 42, 12, 2);
  coins(g, 53, 63, 12, 2);
  coins(g, 86, 97, 12, 2);

  return g;
}

// ---------- уровень 5: Финальный рывок ----------

function buildLevel5() {
  const g = createMap();
  ground(g, 0, 30);
  pit(g, 31, 35);
  ground(g, 36, 62);
  pit(g, 63, 68);
  ground(g, 69, 90);
  pit(g, 91, 95);
  ground(g, 96, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 38, WALK, "F");
  put(g, 56, WALK, "F");
  put(g, 70, WALK, "F");
  put(g, 100, WALK, "F");

  // Ключ на верхней полке и дверь-башня.
  platform(g, 9, 18, 14, 2);
  ladder(g, 8, 13, 19);
  ladder(g, 17, 13, 19);
  put(g, 16, 13, "K");
  doorWall(g, 24, 14);

  // Верхний обход двери.
  platform(g, 16, 30, 11, 1);
  ladder(g, 15, 10, 19);
  ladder(g, 29, 10, 19);

  // Синяя пара и обход по мосту.
  put(g, 40, WALK, "Q");
  gateWall(g, 47, "I", 14);
  platform(g, 42, 53, 13, 1);
  ladder(g, 41, 12, 19);
  ladder(g, 54, 12, 19);

  // Горизонтальная платформа через пропасть.
  put(g, 33, WALK, "M");

  // Падающий мост.
  put(g, 64, WALK, "L");
  put(g, 66, WALK, "L");

  // Движущиеся шипы, пилы, батут и секрет за разрушаемыми блоками.
  put(g, 88, WALK, ">");
  put(g, 73, 15, "W");
  put(g, 79, 15, "W");
  put(g, 76, WALK, "B");
  platform(g, 70, 84, 10, 1);
  ladder(g, 69, 9, 19);
  ladder(g, 85, 9, 19);
  rect(g, 77, 8, 79, 8, "R");
  coins(g, 77, 79, 7, 1);

  put(g, 93, WALK, "M");

  put(g, 12, WALK, "E");
  put(g, 20, 12, "T");
  put(g, 44, WALK, "E");
  put(g, 49, 12, "E");
  put(g, 58, WALK, "T");
  put(g, 72, 9, "E");
  put(g, 80, 9, "E");
  put(g, 98, WALK, "E");
  put(g, 104, WALK, "T");
  put(g, 110, WALK, "E");
  put(g, 108, WALK, "N");

  coins(g, 4, 14, WALK, 2);
  coins(g, 26, 30, WALK, 2);
  coins(g, 37, 46, WALK, 2);
  coins(g, 48, 62, WALK, 2);
  coins(g, 70, 90, WALK, 2);
  coins(g, 97, 112, WALK, 2);
  coins(g, 10, 17, 13, 2);
  coins(g, 17, 29, 10, 2);
  coins(g, 43, 53, 12, 2);
  coins(g, 71, 84, 9, 2);
  coins(g, 72, 84, WALK, 2);

  return g;
}

// ---------- уровень 6: Логово босса ----------

function buildLevel6() {
  const g = createMap();
  ground(g, 0, 21);
  pit(g, 22, 24);
  ground(g, 25, 56);
  pit(g, 57, 59);
  ground(g, 60, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 28, WALK, "F");
  put(g, 48, WALK, "F");
  put(g, 78, WALK, "F");

  // Золотая решётка и верхний обход.
  put(g, 33, WALK, "U");
  gateWall(g, 37, "J", 14);
  platform(g, 30, 46, 12, 1);
  ladder(g, 29, 11, 19);
  ladder(g, 47, 11, 19);

  // Верхняя полка перед ареной.
  platform(g, 62, 74, 14, 2);
  ladder(g, 61, 13, 19);
  ladder(g, 75, 13, 19);

  // Арена: ровный пол, босс и финиш.
  put(g, 88, WALK, "F");
  put(g, 102, WALK, "Z");
  put(g, 116, WALK, "X");

  put(g, 10, WALK, "E");
  put(g, 18, WALK, "E");
  put(g, 31, 11, "E");
  put(g, 42, 11, "T");
  put(g, 51, WALK, "E");
  put(g, 66, 13, "T");
  put(g, 72, 13, "E");
  put(g, 82, WALK, "E");
  put(g, 92, WALK, "E");

  coins(g, 4, 16, WALK, 2);
  coins(g, 26, 34, WALK, 2);
  coins(g, 39, 56, WALK, 2);
  coins(g, 62, 84, WALK, 2);
  coins(g, 31, 45, 11, 2);
  coins(g, 63, 73, 13, 2);
  coins(g, 96, 114, WALK, 2);

  return g;
}

// ---------- уровень 7: Снежные вершины ----------

function buildLevel7() {
  const g = createMap();
  ground(g, 0, 18);
  pit(g, 19, 22);
  ground(g, 23, 48);
  pit(g, 49, 53);
  ground(g, 54, 78);
  pit(g, 79, 82);
  ground(g, 83, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 5, WALK, "F");
  put(g, 26, WALK, "F");
  put(g, 44, WALK, "F");
  put(g, 72, WALK, "F");
  put(g, 86, WALK, "F");

  spikes(g, 28, 30);
  spikes(g, 40, 42);
  spikes(g, 90, 92);
  for (let x = 32; x <= 36; x++) {
    put(g, x, GROUND, "=");
  }

  put(g, 20, WALK, "L");
  put(g, 21, WALK, "L");
  put(g, 50, WALK, "L");
  put(g, 52, WALK, "L");

  platform(g, 24, 36, 14, 2);
  ladder(g, 23, 13, 19);
  ladder(g, 37, 13, 19);

  platform(g, 39, 48, 14, 2);
  ladder(g, 38, 13, 19);
  ladder(g, 46, 13, 19);

  put(g, 60, WALK, "U");
  gateWall(g, 64, "J", 14);
  platform(g, 58, 70, 12, 1);
  ladder(g, 57, 11, 19);
  ladder(g, 71, 11, 19);

  put(g, 62, 17, "V");
  put(g, 102, WALK, "Z");
  put(g, 116, WALK, "X");

  put(g, 10, WALK, "E");
  put(g, 27, 13, "E");
  put(g, 33, WALK, "E");
  put(g, 41, 13, "T");
  put(g, 56, WALK, "E");
  put(g, 63, 11, "T");
  put(g, 68, 11, "E");
  put(g, 70, WALK, "E");
  put(g, 76, WALK, "E");
  put(g, 94, WALK, "E");

  coins(g, 4, 14, WALK, 2);
  coins(g, 24, 46, WALK, 2);
  coins(g, 55, 62, WALK, 2);
  coins(g, 66, 76, WALK, 2);
  coins(g, 84, 112, WALK, 2);
  coins(g, 25, 35, 13, 2);
  coins(g, 40, 47, 13, 2);
  coins(g, 59, 69, 11, 2);

  return g;
}

// ---------- уровень 8: Каменный замок ----------

function buildLevel8() {
  const g = createMap();
  ground(g, 0, 20);
  pit(g, 21, 25);
  ground(g, 26, 52);
  pit(g, 53, 57);
  ground(g, 58, 78);
  pit(g, 79, 83);
  ground(g, 84, 119);

  put(g, 2, WALK, "P");
  put(g, 116, WALK, "X");
  put(g, 4, WALK, "F");
  put(g, 16, 13, "F");
  put(g, 29, WALK, "F");
  put(g, 47, WALK, "F");
  put(g, 86, WALK, "F");

  // Ключ на верхней полке, высокая дверь-башня.
  platform(g, 8, 16, 14, 2);
  ladder(g, 7, 13, 19);
  ladder(g, 15, 13, 19);
  put(g, 14, 13, "K");
  doorWall(g, 19, 10);

  // Горизонтальная платформа через ров.
  put(g, 23, WALK, "M");

  // Синяя пара с верхним обходом.
  put(g, 34, WALK, "Q");
  gateWall(g, 37, "I", 14);
  platform(g, 32, 44, 13, 1);
  ladder(g, 31, 12, 19);
  ladder(g, 45, 12, 19);

  // Падающий мост.
  put(g, 54, WALK, "L");
  put(g, 56, WALK, "L");

  // Пилы, пушка и стрелок наверху.
  put(g, 64, 15, "W");
  put(g, 71, 15, "W");
  put(g, 62, 19, "B");
  platform(g, 62, 74, 13, 1);
  ladder(g, 61, 12, 19);
  ladder(g, 75, 12, 19);

  put(g, 81, WALK, "M");

  put(g, 10, WALK, "E");
  put(g, 28, WALK, "E");
  put(g, 33, 12, "T");
  put(g, 40, 12, "E");
  put(g, 41, WALK, "E");
  put(g, 60, WALK, "E");
  put(g, 66, 12, "E");
  put(g, 70, 12, "T");
  put(g, 72, 12, "N");
  put(g, 76, WALK, "E");
  put(g, 90, WALK, "E");
  put(g, 108, WALK, "E");

  put(g, 102, WALK, "Z");
  put(g, 116, WALK, "X");

  coins(g, 3, 13, WALK, 2);
  coins(g, 27, 50, WALK, 2);
  coins(g, 59, 76, WALK, 2);
  coins(g, 86, 112, WALK, 2);
  coins(g, 9, 15, 13, 2);
  coins(g, 33, 43, 12, 2);
  coins(g, 63, 73, 12, 2);

  return g;
}

const BUILDERS = [
  ["level1.js", "LEVEL_1", buildLevel1],
  ["level2.js", "LEVEL_2", buildLevel2],
  ["level3.js", "LEVEL_3", buildLevel3],
  ["level4.js", "LEVEL_4", buildLevel4],
  ["level5.js", "LEVEL_5", buildLevel5],
  ["level6.js", "LEVEL_6", buildLevel6],
  ["level7.js", "LEVEL_7", buildLevel7],
  ["level8.js", "LEVEL_8", buildLevel8]
];

let failed = false;

for (const [file, , builder] of BUILDERS) {
  const grid = builder();
  const rows = toRows(grid);
  const check = validateLevelRows(rows);
  const reachable = isFinishReachable(rows, { jumpRise: 2, glide: false });
  const problems = [...check.errors, ...check.warnings];
  if (!reachable.reachable) {
    problems.push(`финиш недостижим: ${reachable.reason}`);
  }
  if (problems.length > 0) {
    failed = true;
    console.error(`\n${file}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    continue;
  }
  console.log(
    `${file}: ${rows[0].length}×${rows.length}, монет ${rows.join("").split("C").length - 1}, ` +
      `врагов ${[...rows.join("")].filter(c => "ET^%".includes(c)).length}`
  );
}

if (failed) {
  process.exit(1);
}

const dir = path.join("src", "data", "levels");
for (const [file, constName, builder] of BUILDERS) {
  const rows = toRows(builder());
  const content =
    `// Сгенерировано scripts/build-classic.mjs — не редактировать вручную.\n` +
    `export const ${constName} = ${JSON.stringify(rows, null, 2)};\n`;
  fs.writeFileSync(path.join(dir, file), content, "utf8");
}
console.log("Готово: 8 классических уровней 120×24");
