// ============================================
// КАРТЫ УРОВНЕЙ БОЛЬШОГО МИРА
// ============================================
// Строки уровней и слой воды лежат в worlds-pack.json
// (собирается build-worlds). Метаданные уровней — в worlds.js.

import pack from "./worlds-pack.json";

function emptyWater(rows) {
  return rows.map(row => ".".repeat(row.length));
}

// Возвращает { rows, water } уровня Большого мира.
export function getLevelData(levelId) {
  const entry = pack?.levels?.[levelId];

  if (Array.isArray(entry)) {
    const rows = entry;
    return { rows, water: emptyWater(rows) };
  }

  if (!entry || !Array.isArray(entry.rows)) {
    return null;
  }

  const rows = entry.rows;
  const water = Array.isArray(entry.water)
    ? entry.water
    : emptyWater(rows);

  return { rows, water };
}

export function getLevelRows(levelId) {
  const data = getLevelData(levelId);
  return data ? data.rows : null;
}
