// ============================================
// ГЕНЕРАТОР ЛАБИРИНТА 64×40
// ============================================
// Строит граф комнат (6×5), добавляет петли, выбирает старт и финиш
// в самых далёких комнатах и переносит граф на карту: стены с проёмами,
// полы, лестницы в шахтах, факелы-ориентиры не нужны — демо-уровень
// для проверки нелинейной планировки.
// Всё детерминировано сидом: один сид — одна и та же карта.

import { isFinishReachable } from "./level-reach.js";
import { validateLevelRows } from "./level-format.js";

export const DEMO_LABYRINTH_SEED = 20261218;
export const LABYRINTH_WIDTH = 64;
export const LABYRINTH_HEIGHT = 40;
export const ROOM_COLUMNS = 6;
export const ROOM_FLOORS = 5;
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

function buildRoomGraph(columns, floors, random) {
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

  // Добавляем петли: ~18% от числа комнат (минимум 4).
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
  const targetLoops = Math.max(4, Math.round(nodes * 0.18));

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

function createGrid(width, height) {
  return Array.from({ length: height }, () => new Array(width).fill("."));
}

function floorsAndColumns(width, height) {
  const columns = Math.max(
    3,
    Math.min(ROOM_COLUMNS, Math.floor((width - 4) / ROOM_STEP))
  );
  const floors = Math.max(2, Math.min(ROOM_FLOORS, Math.floor(height / FLOOR_HEIGHT)));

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
  return y >= 0 && y < grid.length && x >= 0 && x < grid[y].length && grid[y][x] === ".";
}

function freeFloorCells(grid, floor, columns, roomColumn) {
  const floorY = floorYAt(grid.length, floor);
  const range = roomInteriorRange(roomColumn);
  const result = [];

  for (let x = range.start; x <= range.end; x++) {
    if (
      cellIsFree(grid, x, floorY - 1) &&
      grid[floorY]?.[x] === "G"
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
  const name = typeof options.name === "string" && options.name.trim()
    ? options.name.trim().slice(0, 40)
    : "Лабиринт 64×40";
  const random = createSeededRandom(seed);
  const { columns, floors } = floorsAndColumns(width, height);
  const graph = buildRoomGraph(columns, floors, random);
  const grid = createGrid(width, height);
  const lastWallX = wallXFor(columns - 1);

  // Внешние стены (слева и справа).
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < LEFT_BORDER || x >= lastWallX) {
        grid[y][x] = "G";
      }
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

  // Расстановка объектов на свободных клетках у пола.
  const occupiedRooms = new Map();

  const roomCells = index => {
    if (!occupiedRooms.has(index)) {
      const { floor, column } = roomOf(index, columns);
      occupiedRooms.set(
        index,
        shuffle(freeFloorCells(grid, floor, columns, column), random)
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
  const finishCell = takeCell(finishRoom, "X");

  if (!startCell || !finishCell) {
    throw new Error("Генератор лабиринта: не нашлось места для старта или финиша.");
  }

  // Чекпоинты вдоль критического пути (каждые 2 комнаты, кроме концов arc).
  for (let index = 2; index < path.length - 1; index += 2) {
    takeCell(path[index], "F");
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
  const enemyCount = Math.min(10, Math.max(6, Math.floor(graph.nodes / 3)));

  for (const index of enemyCandidates.slice(0, enemyCount)) {
    takeCell(index, "E");
  }

  let rows = grid.map(row => row.join(""));

  if (mirrored) {
    rows = rows.map(row => row.split("").reverse().join(""));
  }

  const water = rows.map(row => ".".repeat(row.length));
  const check = validateLevelRows(rows, water);
  const reachable = isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable;

  const startRoomInfo = roomOf(startRoom, columns);
  const finishRoomInfo = roomOf(finishRoom, columns);
  const mirrorColumn = column => (mirrored ? columns - 1 - column : column);

  const metrics = {
    seed,
    width,
    height,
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
    mirrored,
    reachable,
    validationErrors: check.errors,
    validationWarnings: check.warnings
  };

  return {
    name,
    rows,
    water,
    seed,
    width,
    height,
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
