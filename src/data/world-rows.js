// ============================================
// КАРТЫ УРОВНЕЙ БОЛЬШОГО МИРА
// ============================================
// Строки уровней лежат в worlds-pack.json (собирается build-worlds).
// Метаданные уровней — в worlds.js.

import pack from "./worlds-pack.json";

export function getLevelRows(levelId) {
  const rows = pack?.levels?.[levelId];

  return Array.isArray(rows) ? rows : null;
}
