// ============================================
// СБОРКА ПАКА «СЕРЬЁЗНЫЕ» (ПИЛОТ)
// ============================================
// Скрипт собирает длинные уровни из клеточных шаблонов и сразу
// проверяет карту. Пилот — «Долина мостов», 72×16.

import fs from "node:fs";
import path from "node:path";
import { validateLevelRows } from "../src/core/level-format.js";
import { isFinishReachable } from "../src/core/level-reach.js";

const PACK_NAME = "Серьёзные";
const OUT_FILE = path.join("src", "data", "serious-pack.json");

function buildValley() {
  const WIDTH = 72;
  const HEIGHT = 16;
  const GROUND = 13;

  const rows = Array.from({ length: HEIGHT }, () =>
    new Array(WIDTH).fill(".")
  );

  const set = (x, y, char) => {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) {
      rows[y][x] = char;
    }
  };

  const rect = (x0, y0, x1, y1, char) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        set(x, y, char);
      }
    }
  };

  const line = (x0, x1, y, char) => {
    for (let x = x0; x <= x1; x++) {
      set(x, y, char);
    }
  };

  const gap = (x0, x1) => {
    rect(x0, GROUND, x1, HEIGHT - 1, ".");
  };

  // Земля и общий каркас
  rect(0, GROUND, WIDTH - 1, HEIGHT - 1, "G");

  // --- Вход: монеты и батут на верхнюю площадку
  set(2, GROUND - 1, "P");
  line(3, 5, GROUND - 1, "C");
  set(8, GROUND - 1, "B");
  line(10, 12, GROUND - 5, "G");
  line(10, 12, GROUND - 6, "C");

  // --- Первая яма (3 клетки): монеты на дуге прыжка
  gap(13, 15);
  line(13, 15, GROUND - 2, "C");

  // --- Чекпоинт на постаменте и башня с лестницей
  set(17, GROUND - 1, "G");
  set(17, GROUND - 2, "F");
  rect(18, GROUND - 6, 18, GROUND - 1, "H");
  line(19, 22, GROUND - 5, "G");
  line(19, 22, GROUND - 6, "C");

  // --- Односторонняя платформа и шипы
  line(24, 27, GROUND - 2, "O");
  line(24, 27, GROUND - 3, "C");
  set(26, GROUND - 1, "S");
  set(29, GROUND - 1, "E");

  // --- Секрет: батут на верхнюю полку с монетами
  set(32, GROUND - 1, "B");
  line(34, 38, GROUND - 5, "G");
  line(34, 38, GROUND - 6, "C");

  // --- Чекпоинт перед большой ямой и движущаяся платформа
  set(40, GROUND - 1, "G");
  set(40, GROUND - 2, "F");
  gap(42, 48);
  line(45, 47, GROUND - 2, "M");
  line(42, 48, GROUND - 3, "C");

  // --- Чекпоинт перед стрелком
  set(50, GROUND - 1, "G");
  set(50, GROUND - 2, "F");
  line(52, 55, GROUND - 1, "G");
  set(53, GROUND - 2, "T");
  line(54, 55, GROUND - 2, "C");

  // --- Ключ, дверь и пила
  line(56, 57, GROUND - 1, "C");
  set(58, GROUND - 1, "K");
  rect(60, GROUND - 4, 60, GROUND - 2, "G");
  set(60, GROUND - 1, "D");
  line(61, 62, GROUND - 1, "C");
  set(63, GROUND - 1, "W");

  // --- Третий чекпоинт и финишная яма
  set(66, GROUND - 1, "G");
  set(66, GROUND - 2, "F");
  gap(67, 69);
  line(67, 69, GROUND - 2, "C");
  set(70, GROUND - 1, "X");

  return rows.map(row => row.join(""));
}

function auditCoins(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const supports = new Set(["G", "O", "M", "V", "L", "B", "H"]);
  const suspicious = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rows[y][x] !== "C") {
        continue;
      }

      let supported = false;

      for (let dy = 1; dy <= 3 && y + dy < height; dy++) {
        if (supports.has(rows[y + dy][x])) {
          supported = true;
          break;
        }
      }

      if (!supported) {
        suspicious.push({ x, y });
      }
    }
  }

  return suspicious;
}

const LEVELS = [
  {
    name: "Долина мостов",
    biome: "grass",
    note: "Пилот: батуты, лестница, плот, ключ и постаменты-чекпоинты.",
    order: 0,
    rows: buildValley()
  }
];

const pack = {
  version: 1,
  type: "pack",
  name: PACK_NAME,
  author: "",
  levels: LEVELS
};

let failed = false;

for (const level of LEVELS) {
  const width = level.rows[0].length;
  const height = level.rows.length;
  const check = validateLevelRows(level.rows);
  const reach = isFinishReachable(level.rows);
  const suspicious = auditCoins(level.rows);
  const coins = level.rows.join("").split("C").length - 1;

  console.log(`\n${level.name}: ${width}×${height}`);
  console.log("монет:", coins);
  console.log("ошибки:", check.errors);
  console.log("предупреждения:", check.warnings);
  console.log("финиш достижим:", reach.reachable, reach.reason);

  if (suspicious.length > 0) {
    console.log(
      "монеты без опоры рядом:",
      suspicious.map(cell => `${cell.x},${cell.y}`).join(" ")
    );
  }

  if (check.errors.length > 0 || !reach.reachable) {
    failed = true;
  }
}

if (failed) {
  console.error("\nПак не собран: проверь ошибки выше.");
  process.exit(1);
}

fs.writeFileSync(OUT_FILE, JSON.stringify(pack, null, 1), "utf8");
console.log(`\nГотово: ${OUT_FILE}`);
