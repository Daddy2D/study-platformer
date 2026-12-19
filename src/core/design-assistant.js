// ============================================
// ПОМОЩНИК ПРОЕКТИРОВЩИКА
// ============================================
// Чистые проверки и подсказки для редактора: длинные участки без
// чекпоинтов, тупиковые площадки без награды, свет в тёмных уровнях
// и расстановка чекпоинтов/факелов по маршруту.

import { hasSupportBelow, tileAt } from "./level-tiles.js";
import { analyzeReachability } from "./level-reach.js";

export const ROUTE_CHECKPOINT_GAP = 48;
export const TORCH_NEAR_DX = 10;
export const TORCH_NEAR_DY = 2;

const CONTENT_CHARS = new Set([
  "C",
  "K",
  "*",
  "1",
  "2",
  "3",
  "4",
  "F",
  "B",
  "Z",
  "N",
  "U",
  "Q",
  "?",
  "t"
]);

function normalizeRows(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return [];
  }

  return rawRows.map(row =>
    Array.isArray(row) ? row.join("") : String(row ?? "")
  );
}

function cellKey(x, y) {
  return `${x},${y}`;
}

function findCells(rows, char) {
  const cells = [];

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (rows[y][x] === char) {
        cells.push({ x, y });
      }
    }
  }

  return cells;
}

function pathDistances(path) {
  const distances = [0];

  for (let index = 1; index < path.length; index++) {
    const dx = path[index].x - path[index - 1].x;
    const dy = path[index].y - path[index - 1].y;
    distances.push(distances[index - 1] + Math.hypot(dx, dy));
  }

  return distances;
}

function projectOntoPath(path, distances, cell) {
  if (path.length === 0) {
    return null;
  }

  let best = null;

  for (let index = 0; index < path.length - 1; index++) {
    const a = path[index];
    const b = path[index + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;

    if (lengthSquared === 0) {
      continue;
    }

    const t = Math.max(
      0,
      Math.min(1, ((cell.x - a.x) * dx + (cell.y - a.y) * dy) / lengthSquared)
    );
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const distance = Math.hypot(cell.x - px, cell.y - py);

    if (!best || distance < best.distance) {
      best = {
        distance,
        progress: distances[index] + t * (distances[index + 1] - distances[index])
      };
    }
  }

  if (!best) {
    const only = path[0];
    const distance = Math.hypot(cell.x - only.x, cell.y - only.y);
    best = { distance, progress: 0 };
  }

  return best.distance <= 2.2 ? best : null;
}

function routeMarkers(rows, path, distances) {
  const markers = [];

  if (path.length === 0) {
    return { markers, total: 0 };
  }

  markers.push({
    index: 0,
    distance: 0,
    char: "P",
    cell: path[0]
  });

  for (const cell of findCells(rows, "F")) {
    const projected = projectOntoPath(path, distances, cell);

    if (!projected || projected.progress <= 0.5) {
      continue;
    }

    if (
      markers.some(
        marker => Math.abs(marker.distance - projected.progress) < 0.5
      )
    ) {
      continue;
    }

    let pathIndex = 0;

    while (
      pathIndex < distances.length - 1 &&
      distances[pathIndex] < projected.progress
    ) {
      pathIndex++;
    }

    markers.push({
      index: pathIndex,
      distance: projected.progress,
      char: "F",
      cell
    });
  }

  const last = path.length - 1;

  markers.push({
    index: last,
    distance: distances[last],
    char: "X",
    cell: path[last]
  });
  markers.sort((a, b) => a.distance - b.distance);

  return { markers, total: distances[last] };
}

function torchNear(torches, cell) {
  return torches.some(
    torch =>
      Math.abs(torch.x - cell.x) <= TORCH_NEAR_DX &&
      Math.abs(torch.y - cell.y) <= TORCH_NEAR_DY
  );
}

function findRewardlessDeadEnds(rows, analysis, path) {
  if (!analysis.visited || analysis.visited.length === 0) {
    return [];
  }

  const visited = new Set(
    analysis.visited.map(cell => cellKey(cell.x, cell.y))
  );
  const routeNear = new Set();

  for (const cell of path) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        routeNear.add(cellKey(cell.x + dx, cell.y + dy));
      }
    }
  }

  const runs = [];

  for (let y = 0; y < rows.length; y++) {
    const width = rows[y].length;
    let x = 0;
    const belongs = cellX => {
      const char = tileAt(rows, cellX, y);

      if (char === "H") {
        return visited.has(cellKey(cellX, y));
      }

      const support = tileAt(rows, cellX, y + 1);
      return (
        visited.has(cellKey(cellX, y)) &&
        hasSupportBelow(rows, cellX, y) &&
        (support === "G" || support === "=" || support === "O")
      );
    };

    while (x < width) {
      if (!belongs(x)) {
        x++;
        continue;
      }

      const start = x;

      while (x < width && belongs(x)) {
        x++;
      }

      let hasStanding = false;

      for (let cx = start; cx < x; cx++) {
        if (tileAt(rows, cx, y) !== "H") {
          hasStanding = true;
          break;
        }
      }

      if (hasStanding) {
        runs.push({ y, x0: start, x1: x - 1 });
      }
    }
  }

  const deadEnds = [];

  for (const run of runs) {
    let skip = false;

    for (let cx = run.x0; cx <= run.x1 && !skip; cx++) {
      if (routeNear.has(cellKey(cx, run.y))) {
        skip = true;
        break;
      }

      const char = tileAt(rows, cx, run.y);

      if (char === "P" || char === "X") {
        skip = true;
        break;
      }
    }

    if (skip) {
      continue;
    }

    let hasContent = false;

    for (
      let y = Math.max(0, run.y - 2);
      y <= Math.min(rows.length - 1, run.y + 2) && !hasContent;
      y++
    ) {
      for (
        let x = Math.max(0, run.x0 - 2);
        x <= Math.min((rows[y]?.length || 0) - 1, run.x1 + 2);
        x++
      ) {
        if (CONTENT_CHARS.has(tileAt(rows, x, y))) {
          hasContent = true;
          break;
        }
      }
    }

    if (!hasContent) {
      deadEnds.push({ x: run.x0, y: run.y });
    }
  }

  return deadEnds;
}

export function analyzeLevelDesign(rawRows, options = {}) {
  const rows = normalizeRows(rawRows);
  const dark = options.dark === true;
  const jumpRise = Number.isFinite(options.jumpRise) ? options.jumpRise : 4;
  const warnings = [];

  if (rows.length === 0) {
    return {
      reachable: false,
      routeLength: 0,
      maxCheckpointGap: 0,
      deadEnds: [],
      warnings
    };
  }

  const analysis = analyzeReachability(rows, {
    full: true,
    graph: true,
    jumpRise
  });
  const landAnalysis = analyzeReachability(rows, {
    jumpRise,
    glide: false
  });
  const path =
    landAnalysis.reachable && landAnalysis.path.length > 0
      ? landAnalysis.path
      : analysis.path || [];
  const distances = pathDistances(path);
  const { markers, total } = routeMarkers(rows, path, distances);
  const routeCheckpoints = Math.max(0, markers.length - 2);
  const requiredCheckpoints = Math.max(
    0,
    Math.ceil(total / ROUTE_CHECKPOINT_GAP) - 1
  );
  let maxGap = 0;

  for (let index = 1; index < markers.length; index++) {
    maxGap = Math.max(maxGap, markers[index].distance - markers[index - 1].distance);
  }

  if (
    analysis.reachable &&
    total > ROUTE_CHECKPOINT_GAP &&
    routeCheckpoints < requiredCheckpoints
  ) {
    warnings.push(
      `длинный путь без чекпоинта: ${Math.round(maxGap)} клеток`
    );
  }

  const deadEnds = findRewardlessDeadEnds(rows, analysis, path);

  if (deadEnds.length > 0) {
    const shown = deadEnds
      .slice(0, 2)
      .map(cell => `(${cell.x}, ${cell.y})`)
      .join(", ");
    const rest = deadEnds.length > 2 ? ` и ещё ${deadEnds.length - 2}` : "";

    warnings.push(`тупик без награды: ${shown}${rest}`);
  }

  const torches = findCells(rows, "t");
  const groundedTorches = [];
  const hangingTorches = [];

  for (const torch of torches) {
    if (hasSupportBelow(rows, torch.x, torch.y)) {
      groundedTorches.push(torch);
    } else {
      hangingTorches.push(torch);
    }
  }

  if (dark) {
    if (hangingTorches.length > 0) {
      const shown = hangingTorches
        .slice(0, 3)
        .map(cell => `(${cell.x}, ${cell.y})`)
        .join(", ");
      warnings.push(`тёмный уровень: факел без опоры: ${shown}`);
    }

    if (groundedTorches.length > 0) {
      const missing = [];

      for (const cell of [...findCells(rows, "F"), ...findCells(rows, "X")]) {
        if (!torchNear(groundedTorches, cell)) {
          missing.push(
            `${tileAt(rows, cell.x, cell.y) === "F" ? "чекпоинт" : "финиш"} (${cell.x}, ${cell.y})`
          );
        }
      }

      if (missing.length > 0) {
        warnings.push(
          `тёмный уровень: без факела рядом — ${missing
            .slice(0, 3)
            .join(", ")}${missing.length > 3 ? ` и ещё ${missing.length - 3}` : ""}`
        );
      }
    }
  }

  return {
    reachable: analysis.reachable,
    routeLength: total,
    maxCheckpointGap: maxGap,
    checkpointsOnRoute: Math.max(0, markers.length - 2),
    deadEnds,
    hangingTorches,
    warnings
  };
}

function isWaterCell(waters, x, y) {
  return Boolean(waters && waters[y]?.[x] === "~");
}

function addReserved(reserved, x, y, radius = 0) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      reserved.add(cellKey(x + dx, y + dy));
    }
  }
}

function findFloorCellNear(target, rows, grid, waters, reserved) {
  let best = null;
  let bestDistance = Infinity;

  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = target.x + dx;
      const y = target.y + dy;

      if (
        x < 1 ||
        y < 1 ||
        y >= rows.length ||
        x >= (rows[y]?.length || 0) ||
        grid[y][x] !== "." ||
        !hasSupportBelow(rows, x, y) ||
        isWaterCell(waters, x, y) ||
        reserved.has(cellKey(x, y))
      ) {
        continue;
      }

      const distance = Math.hypot(dx, dy);

      if (distance < bestDistance) {
        bestDistance = distance;
        best = { x, y };
      }
    }
  }

  return best;
}

function findTorchCellNear(marker, rows, grid, waters, reserved) {
  let best = null;
  let bestScore = Infinity;
  const width = Math.max(...rows.map(row => row.length));

  for (
    let y = Math.max(1, marker.y - TORCH_NEAR_DY);
    y <= Math.min(rows.length - 1, marker.y + TORCH_NEAR_DY);
    y++
  ) {
    for (
      let x = Math.max(1, marker.x - TORCH_NEAR_DX);
      x <= Math.min(width - 1, marker.x + TORCH_NEAR_DX);
      x++
    ) {
      if (
        grid[y]?.[x] !== "." ||
        !hasSupportBelow(rows, x, y) ||
        isWaterCell(waters, x, y) ||
        reserved.has(cellKey(x, y))
      ) {
        continue;
      }

      const dx = Math.abs(x - marker.x);
      const dy = Math.abs(y - marker.y);
      const score = dy * 12 + dx;

      if (score < bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }

  return best;
}

export function planRouteAssist(rawRows, options = {}) {
  const rows = normalizeRows(rawRows);
  const grid = rows.map(row => row.split(""));
  const waters = Array.isArray(options.water)
    ? normalizeRows(options.water).map(row => row.split(""))
    : null;
  const dark = options.dark === true;
  const jumpRise = Number.isFinite(options.jumpRise) ? options.jumpRise : 4;
  const result = { checkpoints: [], torches: [] };

  if (rows.length === 0) {
    return result;
  }

  const analysis = analyzeReachability(rows, {
    full: true,
    jumpRise
  });
  const landAnalysis = analyzeReachability(rows, {
    jumpRise,
    glide: false
  });
  const path =
    landAnalysis.reachable && landAnalysis.path.length > 0
      ? landAnalysis.path
      : analysis.path || [];

  if (!analysis.reachable || path.length === 0) {
    return result;
  }

  const distances = pathDistances(path);
  const { markers } = routeMarkers(rows, path, distances);
  const reserved = new Set();

  for (const cell of [
    ...findCells(rows, "P"),
    ...findCells(rows, "F"),
    ...findCells(rows, "X")
  ]) {
    addReserved(reserved, cell.x, cell.y, 1);
  }

  if (options.checkpoints !== false) {
    for (let index = 1; index < markers.length; index++) {
      const from = markers[index - 1];
      const to = markers[index];
      const gap = to.distance - from.distance;

      if (gap <= ROUTE_CHECKPOINT_GAP) {
        continue;
      }

      const parts = Math.ceil(gap / ROUTE_CHECKPOINT_GAP);

      for (let part = 1; part < parts; part++) {
        const targetDistance = from.distance + (gap * part) / parts;
        let bestIndex = 0;
        let bestDelta = Infinity;

        for (let point = from.index; point <= to.index; point++) {
          const delta = Math.abs(distances[point] - targetDistance);

          if (delta < bestDelta) {
            bestDelta = delta;
            bestIndex = point;
          }
        }

        const cell = findFloorCellNear(
          path[bestIndex],
          rows,
          grid,
          waters,
          reserved
        );

        if (!cell) {
          continue;
        }

        result.checkpoints.push(cell);
        grid[cell.y][cell.x] = "F";
        addReserved(reserved, cell.x, cell.y, 1);
      }
    }
  }

  if (dark && options.torches !== false) {
    const plannedTorches = [];
    const markersForTorches = [
      ...findCells(rows, "P"),
      ...findCells(rows, "F"),
      ...findCells(rows, "X"),
      ...result.checkpoints
    ];

    for (const marker of markersForTorches) {
      if (
        torchNear(plannedTorches, marker) ||
        torchNear(findCells(rows, "t"), marker)
      ) {
        continue;
      }

      const cell = findTorchCellNear(marker, rows, grid, waters, reserved);

      if (cell) {
        plannedTorches.push(cell);
        grid[cell.y][cell.x] = "t";
      }
    }

    result.torches = plannedTorches;
  }

  return result;
}
