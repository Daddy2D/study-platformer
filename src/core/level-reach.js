// ============================================
// ДОСТИЖИМОСТЬ ФИНИША (ЭВРИСТИКА)
// ============================================
// Грубая проверка: можно ли добраться от старта до финиша
// прыжками, падениями, лестницами и батутами. Это не симуляция
// физики, а граф опорных клеток, поэтому результат — предупреждение,
// а не приговор: карту всё равно нужно проверять в игре.

import { hasSupportBelow, tileAt } from "./level-tiles.js";

// Насколько высоко и далеко можно прыгнуть (в клетках).
// Общая эвристика для старых карт: прыжок с двойным подъёмом.
// Строгие проверки (снега) передают реальный предел options.jumpRise = 2:
// одиночный прыжок (jumpForce −13, gravity 0.6) поднимает ~140 px.
const JUMP_RISE = 5;
const JUMP_DISTANCE = 4;
const HOOK_RANGE = 6;
const SPRING_RISE = 8;
const SPRING_DISTANCE = 6;
const MAX_DISTANCE = 6;
const GLIDE_MAX_DISTANCE = 14;
const GLIDE_PER_FALL = 2;
const LADDER_RADIUS = 2;

// Платформы, которые могут висеть над ямой
const FLOATING_PLATFORMS = new Set(["M", "V", "L", "O", "+"]);

export function analyzeReachability(rawRows, options = {}) {
  const jumpRise = Number.isFinite(options.jumpRise)
    ? options.jumpRise
    : JUMP_RISE;
  // Общие проверки считают способности доступными; конкретный уровень
  // Большого мира передаёт glide: false, если планера на входе нет,
  // а генератор — options.abilities/options.water для проверки замков.
  const abilityFlags =
    options.abilities && typeof options.abilities === "object"
      ? options.abilities
      : null;
  const hasAbility = id => (abilityFlags ? abilityFlags[id] !== false : true);
  const glide = abilityFlags
    ? hasAbility("glide")
    : options.glide !== false;
  const push = hasAbility("push");
  const swim = hasAbility("swim");
  const hook = hasAbility("hook");
  const hazardsBlock = options.hazards === true;
  const waterRows = Array.isArray(options.water) ? options.water : null;
  const waterAt = (x, y) =>
    tileAt(rows, x, y) === "~" ||
    Boolean(waterRows && tileAt(waterRows, x, y) === "~");

  const visited = new Set();
  const parents = new Map();
  const collectGraph = options.graph === true;
  const edges = [];
  const edgeSeen = new Set();
  let targetKey = null;
  const finish = (reachable, reason) => {
    const path = [];
    const seen = new Set();
    let cursor = targetKey;

    while (cursor && !seen.has(cursor)) {
      seen.add(cursor);
      const [x, y] = cursor.split(",").map(Number);
      path.unshift({ x, y });
      cursor = parents.get(cursor);
    }

    return {
      reachable,
      reason,
      visited: [...visited].map(key => {
        const [x, y] = key.split(",").map(Number);
        return { x, y };
      }),
      path,
      ...(collectGraph ? { edges } : {})
    };
  };

  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return finish(false, "нет карты");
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

    if (char === "G" || char === "=") {
      return true;
    }

    if (char === "Y") {
      return !push;
    }

    if (char === "S") {
      return hazardsBlock;
    }

    if (!swim && waterAt(x, y)) {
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

      return below === "G" || below === "R" || below === "=" || (doorBlocks && below === "D");
    }

    return false;
  };
  const isLadder = (x, y) => tileAt(rows, x, y) === "H";
  const cellKey = (x, y) => `${x},${y}`;
  // Крюк перелетает шипы: для него они не преграда.
  const lineBlocks = hazardsBlock
    ? (x, y) => (tileAt(rows, x, y) === "S" ? false : blocks(x, y))
    : blocks;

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
      const isAnchor = char === "A" && hook;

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
    return finish(false, "в карте нет старта P");
  }

  if (finishes.length === 0) {
    return finish(false, "в карте нет финиша X");
  }

  const queue = [start];
  visited.add(cellKey(start.x, start.y));
  let reachedFinish = false;

  while (queue.length > 0) {
    const node = queue.shift();

    const nearFinish = finishes.some(
      finishCell =>
        Math.abs(finishCell.x - node.x) <= 1 &&
        Math.abs(finishCell.y - node.y) <= 1
    );

    if (nearFinish) {
      reachedFinish = true;
      targetKey = cellKey(node.x, node.y);

      if (!options.full) {
        return finish(true, "");
      }
    }

    const maxDx = glide ? GLIDE_MAX_DISTANCE : SPRING_DISTANCE;

    for (let dx = -maxDx; dx <= maxDx; dx++) {
      for (let dy = -SPRING_RISE; dy < height; dy++) {
        if (dx === 0 && dy === 0) {
          continue;
        }

        const next = nodes.get(cellKey(node.x + dx, node.y + dy));

        if (!next || !canMove(node, next, dx, dy, jumpRise, glide)) {
          continue;
        }

        const viaHook = node.anchor || next.anchor;

        if (
          viaHook
            ? !lineClear(rows, node, next, lineBlocks)
            : !pathClear(rows, node, next, blocks)
        ) {
          continue;
        }

        const nextKey = cellKey(next.x, next.y);

        if (collectGraph) {
          const fromKey = cellKey(node.x, node.y);
          const edgeKey =
            fromKey < nextKey ? `${fromKey}|${nextKey}` : `${nextKey}|${fromKey}`;

          if (!edgeSeen.has(edgeKey)) {
            edgeSeen.add(edgeKey);
            edges.push([fromKey, nextKey]);
          }
        }

        if (!visited.has(nextKey)) {
          visited.add(nextKey);
          parents.set(nextKey, cellKey(node.x, node.y));
          queue.push(next);
        }
      }
    }
  }

  return finish(
    reachedFinish,
    reachedFinish ? "" : "финиш не найден по прыжкам, падениям и лестницам"
  );
}

export function isFinishReachable(rawRows, options = {}) {
  const result = analyzeReachability(rawRows, options);

  return { reachable: result.reachable, reason: result.reason };
}

function canMove(from, to, dx, dy, jumpRise, glide = false) {
  const distance = Math.abs(dx);

  // Крюк тянет до 6 клеток по прямой (евклидово), а не по квадрату
  if (from.anchor || to.anchor) {
    return Math.hypot(dx, dy) <= HOOK_RANGE;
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

    return rise <= jumpRise && distance <= JUMP_DISTANCE;
  }

  // Вниз: с планером можно спланировать дальше. При падении 2.2 px/кадр
  // и 5 px/кадр по горизонтали выходит ~2.27 клетки на клетку спуска.
  if (glide && dy > 0) {
    const limit = Math.min(
      GLIDE_MAX_DISTANCE,
      MAX_DISTANCE + dy * GLIDE_PER_FALL
    );

    return distance <= limit;
  }

  // Вниз или по ровному: прыжок с падением или шаг
  return distance <= MAX_DISTANCE;
}

// Прямая видимость из клетки в клетку — так крюк тянет игрока
// к якорю: любой твёрдый тайл на отрезке обрывает подтягивание.
function lineClear(rows, from, to, blocks) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 4));

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.round(from.x + dx * t);
    const y = Math.round(from.y + dy * t);

    if ((x !== from.x || y !== from.y) && blocks(x, y)) {
      return false;
    }
  }

  return true;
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

