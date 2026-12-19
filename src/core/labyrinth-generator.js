// ============================================
// ГЕНЕРАТОР ЛАБИРИНТА 64×40 (и других размеров до 120×40)
// ============================================
// Строит граф комнат, добавляет петли, выбирает старт и финиш
// в самых далёких комнатах и переносит граф на карту: стены с проёмами,
// полы, лестницы в шахтах, комнатные шаблоны под стиль биома
// (колонны, уступы, террасы, лёд, факелы-ориентиры).
// Всё детерминировано сидом: один сид — одна и та же карта.

import { isFinishReachable } from "./level-reach.js";
import { validateLevelRows } from "./level-format.js";

export const DEMO_LABYRINTH_SEED = 20261218;
export const LABYRINTH_WIDTH = 64;
export const LABYRINTH_HEIGHT = 40;
export const ROOM_COLUMNS = 6;
export const ROOM_FLOORS = 5;

export const LABYRINTH_STYLES = [
  "meadow",
  "forest",
  "caves",
  "snow",
  "sky",
  "castle",
  "storm"
];

export const LABYRINTH_STYLE_LABELS = {
  meadow: "Поляны",
  forest: "Лес",
  caves: "Пещеры",
  snow: "Снега",
  sky: "Небеса",
  castle: "Замок",
  storm: "Гроза"
};

export const LABYRINTH_COMPLEXITIES = ["easy", "normal", "hard"];

export const LABYRINTH_COMPLEXITY_LABELS = {
  easy: "Спокойный",
  normal: "Обычный",
  hard: "Сложный"
};

export const LABYRINTH_SIZES = [
  { width: 48, height: 32, label: "Компактный 48×32" },
  { width: 64, height: 40, label: "Стандартный 64×40" },
  { width: 80, height: 40, label: "Большой 80×40" }
];

const STYLE_BY_BIOME = {
  grass: "meadow",
  forest: "forest",
  caves: "caves",
  snow: "snow",
  sky: "sky",
  castle: "castle",
  storm: "storm"
};

const COMPLEXITY_RULES = {
  easy: { loopRatio: 0.1, minLoops: 3, enemyFactor: 0.7 },
  normal: { loopRatio: 0.18, minLoops: 4, enemyFactor: 1 },
  hard: { loopRatio: 0.26, minLoops: 6, enemyFactor: 1.3 }
};

const STYLE_RULES = {
  meadow: {
    features: [
      ["open", 25],
      ["pillars", 20],
      ["ledges", 20],
      ["terrace", 10],
      ["bridge", 10],
      ["treasure", 10],
      ["water", 5]
    ],
    iceChance: 0,
    torchChance: 0.15,
    stormTorches: false
  },
  forest: {
    features: [
      ["open", 18],
      ["pillars", 25],
      ["ledges", 18],
      ["terrace", 10],
      ["bridge", 10],
      ["treasure", 10],
      ["water", 9]
    ],
    iceChance: 0,
    torchChance: 0.25,
    stormTorches: false
  },
  caves: {
    features: [
      ["open", 12],
      ["pillars", 25],
      ["ledges", 18],
      ["terrace", 10],
      ["bridge", 10],
      ["treasure", 10],
      ["water", 15]
    ],
    iceChance: 0,
    torchChance: 0.55,
    stormTorches: false
  },
  snow: {
    features: [
      ["open", 22],
      ["pillars", 18],
      ["ledges", 20],
      ["terrace", 10],
      ["bridge", 12],
      ["treasure", 10],
      ["water", 8]
    ],
    iceChance: 0.55,
    torchChance: 0.2,
    stormTorches: false
  },
  sky: {
    features: [
      ["open", 28],
      ["pillars", 18],
      ["ledges", 20],
      ["terrace", 8],
      ["bridge", 12],
      ["treasure", 10],
      ["water", 4]
    ],
    iceChance: 0,
    torchChance: 0.15,
    stormTorches: false
  },
  castle: {
    features: [
      ["open", 10],
      ["pillars", 25],
      ["ledges", 18],
      ["terrace", 12],
      ["bridge", 12],
      ["treasure", 12],
      ["water", 11]
    ],
    iceChance: 0,
    torchChance: 0.5,
    stormTorches: false
  },
  storm: {
    features: [
      ["open", 20],
      ["pillars", 25],
      ["ledges", 20],
      ["terrace", 10],
      ["bridge", 13],
      ["treasure", 12]
    ],
    iceChance: 0,
    torchChance: 1,
    stormTorches: true
  }
};

const ROOM_STEP = 10;
const ROOM_INTERIOR_WIDTH = 9;
const FLOOR_HEIGHT = 8;
const FLOOR_TOP_ROW = 7; // высота комнаты над полом (7 клеток)
const LEFT_BORDER = 2;

// Быстрый детерминированный ГПСЧ (mulberry32).
export function createSeededRandom(seed) {
  let state = (Number(seed) || 1) >>> 0;

  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function shuffle(list, random) {
  const result = list.slice();

  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }

  return result;
}

function pickWeighted(entries, random) {
  const total = entries.reduce((sum, entry) => sum + entry[1], 0);
  let roll = random() * total;

  for (const [value, weight] of entries) {
    roll -= weight;

    if (roll <= 0) {
      return value;
    }
  }

  return entries[entries.length - 1][0];
}

function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function roomNeighbors(index, columns, floors) {
  const floor = Math.floor(index / columns);
  const column = index % columns;
  const result = [];

  if (column > 0) result.push(index - 1);
  if (column < columns - 1) result.push(index + 1);
  if (floor > 0) result.push(index - columns);
  if (floor < floors - 1) result.push(index + columns);

  return result;
}

function roomOf(index, columns) {
  return {
    floor: Math.floor(index / columns),
    column: index % columns
  };
}

function buildRoomGraph(columns, floors, random, complexity) {
  const nodes = columns * floors;
  const edgeKeys = new Set();
  const edges = [];

  const addEdge = (a, b) => {
    const key = edgeKey(a, b);

    if (a === b || edgeKeys.has(key)) {
      return false;
    }

    edgeKeys.add(key);
    edges.push({ a: Math.min(a, b), b: Math.max(a, b) });
    return true;
  };

  // Случайный DFS по комнатам — связное дерево.
  const start = randInt(random, 0, nodes - 1);
  const visited = new Set([start]);
  const stack = [start];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const candidates = shuffle(
      roomNeighbors(current, columns, floors).filter(
        neighbor => !visited.has(neighbor)
      ),
      random
    );

    if (candidates.length === 0) {
      stack.pop();
      continue;
    }

    const next = candidates[0];
    visited.add(next);
    addEdge(current, next);
    stack.push(next);
  }

  // Добавляем петли: доля от числа комнат зависит от сложности.
  const allPossible = [];

  for (let index = 0; index < nodes; index++) {
    const { floor, column } = roomOf(index, columns);

    if (column < columns - 1) {
      allPossible.push({ a: index, b: index + 1 });
    }

    if (floor < floors - 1) {
      allPossible.push({ a: index, b: index + columns });
    }
  }

  const extra = shuffle(
    allPossible.filter(edge => !edgeKeys.has(edgeKey(edge.a, edge.b))),
    random
  );
  const rules = COMPLEXITY_RULES[complexity];
  const targetLoops = Math.max(
    rules.minLoops,
    Math.round(nodes * rules.loopRatio)
  );

  for (let index = 0; index < Math.min(targetLoops, extra.length); index++) {
    addEdge(extra[index].a, extra[index].b);
  }

  const adjacency = Array.from({ length: nodes }, () => []);

  for (const edge of edges) {
    adjacency[edge.a].push(edge.b);
    adjacency[edge.b].push(edge.a);
  }

  return {
    nodes,
    edges,
    adjacency,
    verticalEdges: edges.filter(edge => Math.abs(edge.a - edge.b) === columns)
      .length,
    horizontalEdges: edges.filter(edge => Math.abs(edge.a - edge.b) === 1)
      .length
  };
}

function bfsDistances(start, adjacency) {
  const distance = new Array(adjacency.length).fill(-1);
  const parent = new Array(adjacency.length).fill(-1);
  const queue = [start];
  distance[start] = 0;

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];

    for (const next of adjacency[current]) {
      if (distance[next] !== -1) {
        continue;
      }

      distance[next] = distance[current] + 1;
      parent[next] = current;
      queue.push(next);
    }
  }

  return { distance, parent };
}

function buildPath(parent, finish) {
  const path = [];

  for (let current = finish; current !== -1; current = parent[current]) {
    path.push(current);
  }

  return path.reverse();
}

function reachableWithoutEdge(start, adjacency, skipA, skipB) {
  const visited = new Set([start]);
  const queue = [start];

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];

    for (const next of adjacency[current]) {
      const isSkipped =
        (current === skipA && next === skipB) ||
        (current === skipB && next === skipA);

      if (isSkipped || visited.has(next)) {
        continue;
      }

      visited.add(next);
      queue.push(next);
    }
  }

  return visited;
}

function createGrid(width, height) {
  return Array.from({ length: height }, () => new Array(width).fill("."));
}

function floorsAndColumns(width, height) {
  const columns = Math.max(
    3,
    Math.min(12, Math.floor((width - 3) / ROOM_STEP))
  );
  const floors = Math.max(
    2,
    Math.min(ROOM_FLOORS, Math.floor(height / FLOOR_HEIGHT))
  );

  return { columns, floors };
}

function floorYAt(height, floor) {
  return height - 1 - floor * FLOOR_HEIGHT;
}

function roomInteriorRange(roomColumn) {
  const start = LEFT_BORDER + roomColumn * ROOM_STEP;
  return { start, end: start + ROOM_INTERIOR_WIDTH - 1 };
}

function wallXFor(roomColumn) {
  return LEFT_BORDER + roomColumn * ROOM_STEP + ROOM_INTERIOR_WIDTH;
}

function cellIsFree(grid, x, y) {
  return (
    y >= 0 &&
    y < grid.length &&
    x >= 0 &&
    x < grid[y].length &&
    grid[y][x] === "."
  );
}

function floorSupports(grid, floorY, x) {
  const tile = grid[floorY]?.[x];
  return tile === "G" || tile === "=";
}

function freeFloorCells(grid, floor, roomColumn, waterGrid = null) {
  const floorY = floorYAt(grid.length, floor);
  const range = roomInteriorRange(roomColumn);
  const result = [];

  for (let x = range.start; x <= range.end; x++) {
    if (
      cellIsFree(grid, x, floorY - 1) &&
      floorSupports(grid, floorY, x) &&
      waterGrid?.[floorY - 1]?.[x] !== "~"
    ) {
      result.push({ x, y: floorY - 1 });
    }
  }

  return result;
}

function occupyCell(grid, x, y, char) {
  if (!cellIsFree(grid, x, y)) {
    return false;
  }

  grid[y][x] = char;
  return true;
}

function canPlaceSolid(grid, x, floorY, heightCells) {
  for (let dy = 1; dy <= heightCells; dy++) {
    if (!cellIsFree(grid, x, floorY - dy)) {
      return false;
    }
  }

  return true;
}

function placeSolid(grid, x, floorY, heightCells) {
  for (let dy = 1; dy <= heightCells; dy++) {
    grid[floorY - dy][x] = "G";
  }
}

function addRoomTemplate(grid, options) {
  const {
    floorY,
    range,
    random,
    rules,
    isEdgeRoom,
    ladderColumns,
    waterGrid = null,
    allowWater = true
  } = options;
  const features = options.features;
  const featureEntries = (options.featureEntries || rules.features).filter(
    ([featureKind]) => allowWater || featureKind !== "water"
  );
  const kind = isEdgeRoom
    ? "open"
    : pickWeighted(featureEntries, random);
  const localIsSafe = local => {
    const x = range.start + local;

    for (const ladderX of ladderColumns) {
      if (Math.abs(x - ladderX) <= 1) {
        return false;
      }
    }

    return true;
  };
  const localsFor = list => list.every(localIsSafe);
  const localX = local => range.start + local;
  const addTopCoins = (locals, count) => {
    for (const local of shuffle(locals, random).slice(0, count)) {
      const x = localX(local);

      if (occupyCell(grid, x, floorY - 3, "C")) {
        features.featureCoins++;
      }
    }
  };

  if (kind === "pillars") {
    const candidates = shuffle(
      [2, 3, 4, 5, 6].filter(localIsSafe),
      random
    );
    const count = random() < 0.4 ? 2 : 1;
    let placed = 0;

    for (const local of candidates.slice(0, count)) {
      const x = localX(local);

      if (!canPlaceSolid(grid, x, floorY, 2)) {
        continue;
      }

      placeSolid(grid, x, floorY, 2);
      placed++;

      if (random() < 0.6) {
        addTopCoins([local], 1);
      }
    }

    if (placed > 0) {
      features.pillars++;
      return;
    }
  } else if (kind === "ledges") {
    const width = random() < 0.5 ? 2 : 3;
    const starts = [2, 3, 4, 5, 6].filter(local => {
      for (let offset = 0; offset < width; offset++) {
        if (!localIsSafe(local + offset) || local + offset > 6) {
          return false;
        }
      }

      return true;
    });
    const startLocal = shuffle(starts, random)[0];

    if (startLocal !== undefined) {
      const locals = [];

      for (let offset = 0; offset < width; offset++) {
        locals.push(startLocal + offset);
      }

      if (locals.every(local => canPlaceSolid(grid, localX(local), floorY, 2))) {
        for (const local of locals) {
          placeSolid(grid, localX(local), floorY, 2);
        }

        features.ledges++;
        addTopCoins(locals, width === 2 ? 1 : 2);
        return;
      }
    }
  } else if (kind === "terrace") {
    const lowLocals = random() < 0.5 ? [2, 3] : [5, 6];
    const highLocals =
      lowLocals[0] === 2 ? [4, 5] : [3, 4];
    const allLocals = [...lowLocals, ...highLocals];

    if (
      localsFor(allLocals) &&
      lowLocals.every(local => canPlaceSolid(grid, localX(local), floorY, 1)) &&
      highLocals.every(local => canPlaceSolid(grid, localX(local), floorY, 2))
    ) {
      for (const local of lowLocals) {
        placeSolid(grid, localX(local), floorY, 1);
      }

      for (const local of highLocals) {
        placeSolid(grid, localX(local), floorY, 2);
      }

      features.terraces++;
      addTopCoins(highLocals, 1);
      return;
    }
  } else if (kind === "bridge") {
    const locals = [3, 4, 5];

    if (
      localsFor(locals) &&
      locals.every(local => cellIsFree(grid, localX(local), floorY - 2))
    ) {
      for (const local of locals) {
        grid[floorY - 2][localX(local)] = "O";
      }

      features.bridges++;

      for (const local of shuffle(locals, random).slice(0, 2)) {
        if (occupyCell(grid, localX(local), floorY - 3, "C")) {
          features.featureCoins++;
        }
      }

      return;
    }
  } else if (kind === "treasure") {
    const locals = [3, 4, 5];

    if (
      localsFor(locals) &&
      locals.every(local => canPlaceSolid(grid, localX(local), floorY, 1))
    ) {
      for (const local of locals) {
        placeSolid(grid, localX(local), floorY, 1);
      }

      features.treasures++;

      for (const local of locals) {
        if (occupyCell(grid, localX(local), floorY - 2, "C")) {
          features.featureCoins++;
        }
      }

      return;
    }
  } else if (kind === "water") {
    const pairs = shuffle(
      [
        [3, 4],
        [4, 5],
        [2, 3],
        [5, 6]
      ],
      random
    );
    const pair = pairs.find(candidate =>
      candidate.every(local => {
        const x = localX(local);
        return (
          localIsSafe(local) &&
          cellIsFree(grid, x, floorY - 1) &&
          waterGrid?.[floorY - 1]?.[x] === "."
        );
      })
    );

    if (pair) {
      for (const local of pair) {
        waterGrid[floorY - 1][localX(local)] = "~";
      }

      features.waterPools++;
      return;
    }
  }

  features.open++;
}

function addRoomIce(grid, floorY, range, random, features) {
  const length = randInt(random, 2, 4);
  const startLocal = randInt(random, 2, 6 - length + 1);
  let placed = 0;

  for (let offset = 0; offset < length; offset++) {
    const x = range.start + startLocal + offset;

    if (grid[floorY]?.[x] === "G") {
      grid[floorY][x] = "=";
      placed++;
    }
  }

  features.iceCells += placed;
}

function addRoomTorches(grid, floorY, range, random, count, features, waterGrid = null) {
  const candidates = [];

  for (let local = 1; local <= 7; local++) {
    const x = range.start + local;

    if (
      cellIsFree(grid, x, floorY - 1) &&
      waterGrid?.[floorY - 1]?.[x] !== "~"
    ) {
      candidates.push(x);
    }
  }

  for (const x of shuffle(candidates, random).slice(0, count)) {
    if (occupyCell(grid, x, floorY - 1, "t")) {
      features.torches++;
    }
  }
}

export function generateLabyrinthLevel(options = {}) {
  const width = Number.isInteger(options.width)
    ? Math.min(120, Math.max(44, options.width))
    : LABYRINTH_WIDTH;
  const height = Number.isInteger(options.height)
    ? Math.min(40, Math.max(32, options.height))
    : LABYRINTH_HEIGHT;
  const seed = Number.isFinite(Number(options.seed))
    ? Math.trunc(Number(options.seed))
    : DEMO_LABYRINTH_SEED;
  const biome =
    typeof options.biome === "string" && STYLE_BY_BIOME[options.biome]
      ? options.biome
      : "grass";
  const style =
    typeof options.style === "string" &&
    LABYRINTH_STYLES.includes(options.style)
      ? options.style
      : STYLE_BY_BIOME[biome];
  const complexity = LABYRINTH_COMPLEXITIES.includes(options.complexity)
    ? options.complexity
    : "normal";
  const rules = STYLE_RULES[style];
  const name =
    typeof options.name === "string" && options.name.trim()
      ? options.name.trim().slice(0, 40)
      : "Лабиринт 64×40";
  const random = createSeededRandom(seed);
  const { columns, floors } = floorsAndColumns(width, height);
  const graph = buildRoomGraph(columns, floors, random, complexity);
  const grid = createGrid(width, height);
  const lastWallX = wallXFor(columns - 1);
  const leftoverTop = height - floors * FLOOR_HEIGHT;

  // Внешние стены (слева и справа).
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < LEFT_BORDER || x >= lastWallX) {
        grid[y][x] = "G";
      }
    }
  }

  // Если высота не кратна 8 — добираем верх толстым каменным сводом.
  for (let y = 0; y < leftoverTop; y++) {
    for (let x = 0; x < width; x++) {
      grid[y][x] = "G";
    }
  }

  // Горизонтальные полы-перекрытия.
  for (let floor = 0; floor < floors; floor++) {
    const floorY = floorYAt(height, floor);

    for (let x = 0; x < width; x++) {
      grid[floorY][x] = "G";
    }
  }

  // Внутренние стены между комнатами.
  for (let floor = 0; floor < floors; floor++) {
    const floorY = floorYAt(height, floor);

    for (let column = 0; column < columns - 1; column++) {
      const wallX = wallXFor(column);

      for (let y = floorY - FLOOR_TOP_ROW; y <= floorY - 1; y++) {
        if (y >= 0) {
          grid[y][wallX] = "G";
        }
      }
    }
  }

  const roomLadders = Array.from({ length: graph.nodes }, () => []);

  // Проёмы и лестницы по рёбрам графа.
  for (const edge of graph.edges) {
    const a = roomOf(edge.a, columns);
    const b = roomOf(edge.b, columns);

    if (a.floor === b.floor) {
      const leftColumn = Math.min(a.column, b.column);
      const wallX = wallXFor(leftColumn);
      const floorY = floorYAt(height, a.floor);

      // Дверной проём 2 клетки в высоту.
      for (let y = floorY - 2; y <= floorY - 1; y++) {
        if (y >= 0) {
          grid[y][wallX] = ".";
        }
      }
      continue;
    }

    // Вертикальное ребро: верхняя комната и нижняя в одном столбце.
    const lower = a.floor < b.floor ? a : b;
    const upper = a.floor < b.floor ? b : a;
    const range = roomInteriorRange(lower.column);
    const ladderX = range.start + randInt(random, 1, ROOM_INTERIOR_WIDTH - 2);
    const upperFloorY = floorYAt(height, upper.floor);
    const lowerFloorY = floorYAt(height, lower.floor);

    // Лестница проходит сквозь дыру в полу верхней комнаты.
    for (let y = upperFloorY - 1; y <= lowerFloorY - 1; y++) {
      if (y >= 0 && y < height) {
        grid[y][ladderX] = "H";
      }
    }

    roomLadders[edge.a].push(ladderX);
    roomLadders[edge.b].push(ladderX);
  }

  // Старт и финиш — в самых далёких комнатах.
  const startRoom = randInt(random, 0, graph.nodes - 1);
  const fromStart = bfsDistances(startRoom, graph.adjacency);
  const farthestDistance = Math.max(...fromStart.distance);
  const farthestRooms = fromStart.distance
    .map((distance, index) => (distance === farthestDistance ? index : -1))
    .filter(index => index >= 0);
  const finishRoom = shuffle(farthestRooms, random)[0];
  const path = buildPath(fromStart.parent, finishRoom);
  const mirrored = random() < 0.5;

  const degrees = graph.adjacency.map(neighbors => neighbors.length);
  const deadEndRooms = degrees.filter(degree => degree === 1).length;
  const branchRooms = graph.nodes - path.length;

  // Горизонтальные рёбра критического пути, без которых финиш недостижим.
  const mandatoryHorizontalEdges = [];

  for (let index = 0; index < path.length - 1; index++) {
    const a = path[index];
    const b = path[index + 1];
    const roomA = roomOf(a, columns);
    const roomB = roomOf(b, columns);

    if (
      roomA.floor !== roomB.floor ||
      Math.abs(roomA.column - roomB.column) !== 1
    ) {
      continue;
    }

    const without = reachableWithoutEdge(startRoom, graph.adjacency, a, b);

    if (!without.has(finishRoom)) {
      mandatoryHorizontalEdges.push({ a, b });
    }
  }

  // Планы замков на критических горизонтальных рёбрах: дверь с ключом,
  // туннель с Толчком, вода с Плаваньем, шипы с Крюком или Планером.
  const abilities = { push: true, swim: true, hook: true, glide: true };
  const lockPlans = [];
  const lockKinds = shuffle(
    ["key", "push", "swim", "hook", "glide"],
    random
  );
  const reservedOpenRooms = new Set();

  for (const edge of mandatoryHorizontalEdges) {
    if (lockPlans.length >= 2 || lockKinds.length === 0) {
      break;
    }

    if (lockPlans.length > 0 && random() >= 0.55) {
      break;
    }

    const kindIndex = lockKinds.findIndex(kind => {
      if (kind === "glide") {
        return (
          edge.b === finishRoom && roomLadders[finishRoom].length === 0
        );
      }

      return true;
    });

    if (kindIndex === -1) {
      continue;
    }

    const [kind] = lockKinds.splice(kindIndex, 1);
    const plan = { kind, edge };

    if (kind === "glide") {
      reservedOpenRooms.add(finishRoom);
    }

    lockPlans.push(plan);
  }

  const waterGrid = createGrid(width, height);
  const allowWaterFeature = !lockPlans.some(plan => plan.kind === "swim");
  const featureEntries = rules.features.filter(
    ([featureKind]) => allowWaterFeature || featureKind !== "water"
  );

  // Комнатные шаблоны, лёд и факелы-ориентиры.
  const features = {
    open: 0,
    pillars: 0,
    ledges: 0,
    terraces: 0,
    bridges: 0,
    treasures: 0,
    waterPools: 0,
    torches: 0,
    iceCells: 0,
    featureCoins: 0
  };

  for (let index = 0; index < graph.nodes; index++) {
    if (reservedOpenRooms.has(index)) {
      features.open++;
      continue;
    }

    const { floor, column } = roomOf(index, columns);
    const floorY = floorYAt(height, floor);
    const range = roomInteriorRange(column);
    const isEdgeRoom = index === startRoom || index === finishRoom;

    addRoomTemplate(grid, {
      floorY,
      range,
      random,
      rules,
      featureEntries,
      isEdgeRoom,
      ladderColumns: roomLadders[index],
      waterGrid,
      allowWater: allowWaterFeature,
      features
    });

    if (!isEdgeRoom && rules.iceChance > 0 && random() < rules.iceChance) {
      addRoomIce(grid, floorY, range, random, features);
    }

    const torchCount = rules.stormTorches
      ? 1 + (random() < 0.5 ? 1 : 0)
      : random() < rules.torchChance
        ? 1
        : 0;

    if (torchCount > 0) {
      addRoomTorches(
        grid,
        floorY,
        range,
        random,
        torchCount,
        features,
        waterGrid
      );
    }
  }

  // Замок «Планер»: в комнате финиша — полоса шипов между входом и финишем.
  for (const plan of lockPlans) {
    if (plan.kind !== "glide") {
      continue;
    }

    const edge = plan.edge;
    const columnA = roomOf(edge.a, columns).column;
    const columnB = roomOf(edge.b, columns).column;
    const floorY = floorYAt(height, roomOf(edge.b, columns).floor);
    const rangeB = roomInteriorRange(columnB);
    const spikeY = floorY - 1;
    const entryLocal = columnA < columnB ? 0 : 8;
    const direction = entryLocal === 0 ? 1 : -1;
    const spikeLocals = [1, 2, 3, 4, 5].map(
      step => entryLocal + direction * step
    );
    let canPlace = true;

    for (const local of spikeLocals) {
      if (!cellIsFree(grid, rangeB.start + local, spikeY)) {
        canPlace = false;
        break;
      }
    }

    if (!canPlace) {
      continue;
    }

    for (const local of spikeLocals) {
      grid[spikeY][rangeB.start + local] = "S";
    }

    const exitLocal = entryLocal + direction * 8;

    plan.glide = {
      entryCell: { x: rangeB.start + entryLocal, y: spikeY },
      exitCell: { x: rangeB.start + exitLocal, y: spikeY },
      centerCell: {
        x: rangeB.start + entryLocal + direction * 3,
        y: spikeY
      }
    };
  }

  // Расстановка объектов на свободных клетках у пола.
  const occupiedRooms = new Map();

  const roomCells = index => {
    if (!occupiedRooms.has(index)) {
      const { floor, column } = roomOf(index, columns);
      occupiedRooms.set(
        index,
        shuffle(freeFloorCells(grid, floor, column, waterGrid), random)
      );
    }

    return occupiedRooms.get(index);
  };

  const takeCell = (index, char) => {
    const cells = roomCells(index);

    while (cells.length > 0) {
      const cell = cells.pop();

      if (occupyCell(grid, cell.x, cell.y, char)) {
        return cell;
      }
    }

    return null;
  };

  const startCell = takeCell(startRoom, "P");
  let finishCell = null;

  for (const plan of lockPlans) {
    if (plan.kind === "glide" && plan.glide) {
      const exit = plan.glide.exitCell;

      if (cellIsFree(grid, exit.x, exit.y)) {
        occupyCell(grid, exit.x, exit.y, "X");
        finishCell = { x: exit.x, y: exit.y };
      }
      break;
    }
  }

  if (!finishCell) {
    finishCell = takeCell(finishRoom, "X");
  }

  if (!startCell || !finishCell) {
    throw new Error("Генератор лабиринта: не нашлось места для старта или финиша.");
  }

  // Чекпоинты вдоль критического пути (каждые 2 комнаты, кроме концов arc).
  for (let index = 2; index < path.length - 1; index += 2) {
    takeCell(path[index], "F");
  }

  // Расстановка дверей, замков способностей и кристаллов.
  let lockInfo = null;
  const abilityGates = [];

  for (const plan of lockPlans) {
    const edge = plan.edge;
    const startSide = reachableWithoutEdge(
      startRoom,
      graph.adjacency,
      edge.a,
      edge.b
    );
    const sideRooms = [...startSide].filter(
      room => room !== startRoom && room !== finishRoom
    );
    const deadEnds = sideRooms.filter(room => degrees[room] === 1);

    if (plan.kind === "glide") {
      if (!plan.glide) {
        continue;
      }

      const roomPool = shuffle(
        deadEnds.length > 0 && random() < 0.4 ? deadEnds : sideRooms,
        random
      );

      for (const crystalRoom of roomPool) {
        const crystalCell = takeCell(crystalRoom, "4");

        if (!crystalCell) {
          continue;
        }

        abilities.glide = false;
        abilityGates.push({
          ability: "glide",
          gate: plan.glide.centerCell,
          exit: plan.glide.exitCell,
          crystal: crystalCell,
          crystalRoom
        });
        break;
      }
      continue;
    }

    const roomPool =
      plan.kind === "key"
        ? shuffle(deadEnds.length > 0 ? deadEnds : sideRooms, random)
        : shuffle(
            deadEnds.length > 0 && random() < 0.4 ? deadEnds : sideRooms,
            random
          );
    const roomA = roomOf(edge.a, columns);
    const roomB = roomOf(edge.b, columns);
    const leftColumn = Math.min(roomA.column, roomB.column);
    const wallX = wallXFor(leftColumn);
    const floorY = floorYAt(height, roomA.floor);
    const gateCell = { x: wallX, y: floorY - 1 };
    const topCell = { x: wallX, y: floorY - 2 };

    if (
      !cellIsFree(grid, gateCell.x, gateCell.y) ||
      !cellIsFree(grid, topCell.x, topCell.y)
    ) {
      continue;
    }

    if (plan.kind === "key") {
      for (const keyRoom of roomPool) {
        const keyCell = takeCell(keyRoom, "K");

        if (keyCell) {
          grid[gateCell.y][gateCell.x] = "D";
          lockInfo = {
            door: gateCell,
            key: keyCell,
            keyRoom
          };
          break;
        }
      }
      continue;
    }

    if (plan.kind === "hook") {
      // Якорь в комнате по ту сторону проёма, ближе к двери.
      const rangeB = roomInteriorRange(roomB.column);
      const enteringFromLeft = roomA.column < roomB.column;
      const anchorLocals = enteringFromLeft ? [1, 2, 3] : [7, 6, 5];
      const anchorRows = [floorY - 2, floorY - 3, floorY - 4];
      let anchorCell = null;

      for (const local of anchorLocals) {
        for (const anchorY of anchorRows) {
          const anchorX = rangeB.start + local;

          if (anchorY >= 0 && cellIsFree(grid, anchorX, anchorY)) {
            anchorCell = { x: anchorX, y: anchorY };
            break;
          }
        }

        if (anchorCell) {
          break;
        }
      }

      if (!anchorCell) {
        continue;
      }

      for (const crystalRoom of roomPool) {
        const crystalCell = takeCell(crystalRoom, "3");

        if (!crystalCell) {
          continue;
        }

        grid[topCell.y][topCell.x] = "S";
        grid[gateCell.y][gateCell.x] = "S";
        grid[anchorCell.y][anchorCell.x] = "A";
        abilities.hook = false;
        abilityGates.push({
          ability: "hook",
          gate: gateCell,
          anchor: anchorCell,
          crystal: crystalCell,
          crystalRoom
        });
        break;
      }
      continue;
    }

    const ability = plan.kind;
    const crystalChar = ability === "push" ? "1" : "2";

    for (const crystalRoom of roomPool) {
      const crystalCell = takeCell(crystalRoom, crystalChar);

      if (!crystalCell) {
        continue;
      }

      if (ability === "push") {
        grid[topCell.y][topCell.x] = "G";
        grid[gateCell.y][gateCell.x] = "Y";
      } else {
        waterGrid[gateCell.y][gateCell.x] = "~";
        waterGrid[topCell.y][topCell.x] = "~";
      }

      abilities[ability] = false;
      abilityGates.push({
        ability,
        gate: gateCell,
        crystal: crystalCell,
        crystalRoom
      });
      break;
    }
  }

  // Монеты: по 1–2 в комнате, в тупиках — дополнительно 2.
  for (let index = 0; index < graph.nodes; index++) {
    const baseCount = index % 3 === 0 ? 2 : 1;

    for (let count = 0; count < baseCount; count++) {
      takeCell(index, "C");
    }

    if (degrees[index] === 1) {
      takeCell(index, "C");
      takeCell(index, "C");
    }
  }

  // Враги: в комнатах не ближе 2 шагов от старта, кроме старта и финиша.
  const enemyCandidates = shuffle(
    Array.from({ length: graph.nodes }, (_, index) => index).filter(
      index =>
        index !== startRoom &&
        index !== finishRoom &&
        fromStart.distance[index] >= 2
    ),
    random
  );
  const baseEnemies = Math.min(10, Math.max(6, Math.floor(graph.nodes / 3)));
  const enemyCount = Math.max(
    3,
    Math.round(baseEnemies * COMPLEXITY_RULES[complexity].enemyFactor)
  );

  for (const index of enemyCandidates.slice(0, enemyCount)) {
    takeCell(index, "E");
  }

  let rows = grid.map(row => row.join(""));
  let water = waterGrid.map(row => row.join(""));

  if (mirrored) {
    rows = rows.map(row => row.split("").reverse().join(""));
    water = water.map(row => row.split("").reverse().join(""));
  }

  const check = validateLevelRows(rows, water);
  const reachable = isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable;

  const startRoomInfo = roomOf(startRoom, columns);
  const finishRoomInfo = roomOf(finishRoom, columns);
  const mirrorColumn = column => (mirrored ? columns - 1 - column : column);

  const metrics = {
    seed,
    width,
    height,
    biome,
    style,
    complexity,
    rooms: graph.nodes,
    roomColumns: columns,
    floors,
    edges: graph.edges.length,
    loops: graph.edges.length - graph.nodes + 1,
    verticalLinks: graph.verticalEdges,
    horizontalLinks: graph.horizontalEdges,
    deadEndRooms,
    junctions: degrees.filter(degree => degree >= 3).length,
    pathRooms: path.length,
    branchRooms,
    startRoom: {
      column: mirrorColumn(startRoomInfo.column),
      floor: startRoomInfo.floor
    },
    finishRoom: {
      column: mirrorColumn(finishRoomInfo.column),
      floor: finishRoomInfo.floor
    },
    startCell: {
      x: mirrored ? width - 1 - startCell.x : startCell.x,
      y: startCell.y
    },
    finishCell: {
      x: mirrored ? width - 1 - finishCell.x : finishCell.x,
      y: finishCell.y
    },
    features,
    lock: lockInfo
      ? {
          door: {
            x: mirrored ? width - 1 - lockInfo.door.x : lockInfo.door.x,
            y: lockInfo.door.y
          },
          key: {
            x: mirrored ? width - 1 - lockInfo.key.x : lockInfo.key.x,
            y: lockInfo.key.y
          },
          keyRoom: {
            column: mirrorColumn(
              roomOf(lockInfo.keyRoom, columns).column
            ),
            floor: roomOf(lockInfo.keyRoom, columns).floor
          }
        }
      : null,
    abilityGates: abilityGates.map(gate => {
      const result = {
        ability: gate.ability,
        gate: {
          x: mirrored ? width - 1 - gate.gate.x : gate.gate.x,
          y: gate.gate.y
        },
        crystal: {
          x: mirrored ? width - 1 - gate.crystal.x : gate.crystal.x,
          y: gate.crystal.y
        },
        crystalRoom: {
          column: mirrorColumn(
            roomOf(gate.crystalRoom, columns).column
          ),
          floor: roomOf(gate.crystalRoom, columns).floor
        }
      };

      if (gate.anchor) {
        result.anchor = {
          x: mirrored ? width - 1 - gate.anchor.x : gate.anchor.x,
          y: gate.anchor.y
        };
      }

      if (gate.exit) {
        result.exit = {
          x: mirrored ? width - 1 - gate.exit.x : gate.exit.x,
          y: gate.exit.y
        };
      }

      return result;
    }),
    mirrored,
    reachable,
    validationErrors: check.errors,
    validationWarnings: check.warnings
  };

  return {
    name,
    rows,
    water,
    abilities,
    seed,
    width,
    height,
    biome,
    style,
    complexity,
    metrics
  };
}

export function describeLabyrinthMetrics(metrics) {
  if (!metrics) {
    return "";
  }

  return (
    `Комнат: ${metrics.rooms} · петель: ${metrics.loops} · ` +
    `тупиков: ${metrics.deadEndRooms} · путь: ${metrics.pathRooms} комнат`
  );
}
