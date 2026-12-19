// ============================================
// УСТАНОВКА ВСТРОЕННОГО ПАКА УРОВНЕЙ
// ============================================
// Встроенный пак «Серьёзные»: уровни пака попадают в «Мои уровни»
// один раз, повторно не дублируются.

import {
  getCustomLevels,
  saveCustomLevel,
  saveLevelSettings
} from "../core/storage.js";

export function installBundledPack(pack) {
  const existing = getCustomLevels();

  // Пак уже стоит — второй раз не добавляем.
  if (existing.some(level => level.pack === pack.name)) {
    return 0;
  }

  let added = 0;

  pack.levels.forEach((item, index) => {
    const level = saveCustomLevel({
      name: item.name,
      rows: item.rows,
      water: Array.isArray(item.water) ? item.water : null,
      biome: item.biome,
      author: item.author || pack.author || "",
      note: item.note || "",
      pack: pack.name,
      order: Number.isInteger(item.order) ? item.order : index,
      abilities: item.abilities,
      dark: item.dark === true,
      imported: true
    });

    if (!level) {
      return;
    }

    if (item.settings) {
      saveLevelSettings(`custom:${level.id}`, item.settings);
    }

    added += 1;
  });

  return added;
}
