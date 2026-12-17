// ============================================
// ДОСТИЖИМОСТЬ ФИНИША (ЭВРИСТИКА)
// ============================================
// Грубая проверка: можно ли добраться от старта до финиша
// прыжками, падениями, лестницами и батутами. Это не симуляция
// физики, а граф опорных клеток, поэтому результат — предупреждение,
// а не приговор: карту всё равно нужно проверять в игре.

import { hasSupportBelow, tileAt } from "./level-tiles.js";

// Насколько высоко и далеко можно прыгнуть (в клетках).
// Двойной прыжок поднимает примерно на пять клеток.
const JUMP_RISE = 5;
const JUMP_DISTANCE = 4;
const SPRING_RISE = 8;
const SPRING_DISTANCE = 6;
const MAX_DISTANCE = 6;
const LADDER_RADIUS = 2;

// Платформы, которые могут висеть над ямой
const FLOATING_PLATFORMS = new Set(["M", "V", "L", "O"]);

export function isFinishReachable(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return { reachable: false, reason: "нет карты" };
  }

  const height = rawRows.length;
  const width = Math.max(...rawRows.map(row => String(row).length));
  const rows = rawRows;

  const hasKey = rows.some(row => String(row).includes("K"));
  const doorBlocks = !hasKey;

  // Что мешает пройти. Разрушаемый блок R ломается головой снизу,
  // поэтому он не стена, если под ним есть свободная клетка.
  const blocks = (x, y) => {
    const char = tileAt(rows, x, y);

    if (char === "G") {
      return true;
    }

    if (char === "D") {
      return doorBlocks;
    }

    // Верхняя половина закрытой двери: символ D на клетку ниже
    if (doorBlocks && tileAt(rows, x, y + 1) === "D") {
      return true;
    }

    if (char === "R") {
      const below = tileAt(rows, x, y + 1);

      return below === "G" || below === "R" || (doorBlocks && below === "D");
    }

    return false;
  };
  const isLadder = (x, y) => tileAt(rows, x, y) === "H";
  const cellKey = (x, y) => `${x},${y}`;

  const nodes = new Map();
  let start = null;
  const finishes = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const char = tileAt(rows, x, y);

      if (char === "X") {
        finishes.push({ x: x, y: y });
      }

      if (blocks(x, y)) {
        continue;
      }

      const isStart = char === "P";
      const isFinish = char === "X";
      // Платформы над ямой — тоже опора: на них можно стоять
      const isFloatingPlatform = FLOATING_PLATFORMS.has(char);
      // Якорь крюка висит в воздухе и соединяет берега пропасти
      const isAnchor = char === "A";

      if (
        !hasSupportBelow(rows, x, y) &&
        !isLadder(x, y) &&
        !isFloatingPlatform &&
        !isAnchor &&
        !isStart &&
        !isFinish
      ) {
        continue;
      }

      const node = {
        x: x,
        y: y,
        ladder: isLadder(x, y),
        spring: char === "B",
        moving: char === "M" || char === "V",
        anchor: isAnchor
      };

      nodes.set(cellKey(x, y), node);

      if (isStart) {
        start = node;
      }
    }
  }

  if (!start) {
    return { reachable: false, reason: "в карте нет старта P" };
  }

  if (finishes.length === 0) {
    return { reachable: false, reason: "в карте нет финиша X" };
  }

  const queue = [start];
  const visited = new Set([cellKey(start.x, start.y)]);

  while (queue.length > 0) {
    const node = queue.shift();

    const nearFinish = finishes.some(
      finish =>
        Math.abs(finish.x - node.x) <= 1 && Math.abs(finish.y - node.y) <= 1
    );

    if (nearFinish) {
      return { reachable: true, reason: "" };
    }

    for (let dx = -SPRING_DISTANCE; dx <= SPRING_DISTANCE; dx++) {
      for (let dy = -SPRING_RISE; dy < height; dy++) {
        if (dx === 0 && dy === 0) {
          continue;
        }

        const next = nodes.get(cellKey(node.x + dx, node.y + dy));

        if (!next || !canMove(node, next, dx, dy)) {
          continue;
        }

        if (!pathClear(rows, node, next, blocks)) {
          continue;
        }

        const nextKey = cellKey(next.x, next.y);

        if (!visited.has(nextKey)) {
          visited.add(nextKey);
          queue.push(next);
        }
      }
    }
  }

  return {
    reachable: false,
    reason: "финиш не найден по прыжкам, падениям и лестницам"
  };
}

function canMove(from, to, dx, dy) {
  const distance = Math.abs(dx);

  // Крюк тянет до 6 клеток и подбрасывает вверх
  if (from.anchor || to.anchor) {
    return distance <= 6 && Math.abs(dy) <= 6;
  }

  // Лестница соединяет соседние клетки, включая ступеньку на платформу
  if (from.ladder || to.ladder) {
    return distance <= LADDER_RADIUS && Math.abs(dy) <= LADDER_RADIUS;
  }

  // Движущаяся платформа сама подвозит игрока в пределах хода
  if (from.moving || to.moving) {
    return distance <= 3 && Math.abs(dy) <= 3;
  }

  // Вверх: прыжок или батут
  if (dy < 0) {
    const rise = -dy;

    if (from.spring) {
      return rise <= SPRING_RISE && distance <= SPRING_DISTANCE;
    }

    return rise <= JUMP_RISE && distance <= JUMP_DISTANCE;
  }

  // Вниз или по ровному: прыжок с падением или шаг
  return distance <= MAX_DISTANCE;
}

// Проверяем, что путь не проходит сквозь землю и блоки.
// Прыжок вверх моделируем как «сначала вверх по своей колонке,
// потом по горизонтали на высоте цели»; падение — наоборот.
function pathClear(rows, from, to, blocks) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sx = Math.sign(dx);

  if (dy < 0) {
    for (let y = from.y - 1; y >= to.y; y--) {
      if (blocks(from.x, y)) {
        return false;
      }
    }

    for (let x = from.x + sx; x !== to.x + sx; x += sx) {
      if (blocks(x, to.y)) {
        return false;
      }
    }

    return true;
  }

  if (dy > 0) {
    for (let x = from.x + sx; x !== to.x + sx; x += sx) {
      if (blocks(x, from.y)) {
        return false;
      }
    }

    for (let y = from.y + 1; y <= to.y; y++) {
      if (blocks(to.x, y)) {
        return false;
      }
    }

    return true;
  }

  for (let x = from.x + sx; x !== to.x + sx; x += sx) {
    if (blocks(x, to.y)) {
      return false;
    }
  }

  return true;
}

