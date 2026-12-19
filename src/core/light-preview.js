// ============================================
// ПРЕДПРОСМОТР СВЕТА ДЛЯ РЕДАКТОРА
// ============================================
// Чистый расчёт без canvas: где светят герой на старте и факелы.
// Радиусы и кривая затухания совпадают с игровым drawLighting,
// чтобы редактор показывал реальные световые пятна тёмного уровня.

import { SETTINGS } from "./settings.js";

export const HERO_LIGHT_RADIUS = 220;
export const TORCH_LIGHT_STRENGTH = 0.95;

const FALLOFF_MIDDLE = 0.55;
const DEFAULT_TILE_SIZE = 48;
const DEFAULT_LIT_THRESHOLD = 0.25;

function rowsToStrings(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return [];
  }

  return rawRows.map(row =>
    Array.isArray(row) ? row.join("") : String(row ?? "")
  );
}

// Кривая как в радиальном градиенте drawLighting:
// strength в центре, 0.55*strength на 55% радиуса и 0 на краю.
function lightAlpha(distance, radius, strength) {
  if (!(radius > 0) || distance >= radius) {
    return 0;
  }

  const ratio = distance / radius;
  const alpha =
    ratio <= FALLOFF_MIDDLE
      ? strength * (1 - (ratio / FALLOFF_MIDDLE) * (1 - FALLOFF_MIDDLE))
      : FALLOFF_MIDDLE * strength * (1 - (ratio - FALLOFF_MIDDLE) / (1 - FALLOFF_MIDDLE));

  return Math.max(0, Math.min(1, alpha));
}

export function getLightPreviewSources(rawRows, options = {}) {
  const rows = rowsToStrings(rawRows);
  const tileSize = options.tileSize || DEFAULT_TILE_SIZE;
  const heroRadius = Number.isFinite(options.heroRadius)
    ? options.heroRadius
    : HERO_LIGHT_RADIUS;
  const torchRadius = Number.isFinite(options.torchRadius)
    ? options.torchRadius
    : SETTINGS.torchLightRadius || 200;
  const sources = [];

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];

    for (let x = 0; x < row.length; x++) {
      const char = row[x];

      if (char === "P") {
        sources.push({
          kind: "hero",
          cellX: x,
          cellY: y,
          x: x * tileSize + tileSize / 2,
          y: y * tileSize + tileSize / 2,
          radius: heroRadius,
          strength: 1
        });
      } else if (char === "t") {
        sources.push({
          kind: "torch",
          cellX: x,
          cellY: y,
          x: x * tileSize + tileSize / 2,
          y: y * tileSize + tileSize / 2,
          radius: torchRadius,
          strength: TORCH_LIGHT_STRENGTH
        });
      }
    }
  }

  return sources;
}

export function buildLightPreview(rawRows, options = {}) {
  const rows = rowsToStrings(rawRows);
  const height = rows.length;
  const width = height > 0 ? Math.max(...rows.map(row => row.length)) : 0;
  const tileSize = options.tileSize || DEFAULT_TILE_SIZE;
  const threshold = Number.isFinite(options.litThreshold)
    ? options.litThreshold
    : DEFAULT_LIT_THRESHOLD;
  const sources = getLightPreviewSources(rows, options);
  const brightness = Array.from({ length: height }, () =>
    new Array(width).fill(0)
  );
  let litCells = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cx = x * tileSize + tileSize / 2;
      const cy = y * tileSize + tileSize / 2;
      let best = 0;

      for (const source of sources) {
        const alpha = lightAlpha(
          Math.hypot(cx - source.x, cy - source.y),
          source.radius,
          source.strength
        );

        if (alpha > best) {
          best = alpha;
        }
      }

      brightness[y][x] = best;

      if (best >= threshold) {
        litCells++;
      }
    }
  }

  const totalCells = width * height;
  const darkCells = totalCells - litCells;

  return {
    width,
    height,
    tileSize,
    sources,
    brightness,
    litCells,
    darkCells,
    litRatio: totalCells > 0 ? litCells / totalCells : 0
  };
}
