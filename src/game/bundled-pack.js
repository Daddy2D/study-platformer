// ============================================
// УСТАНОВКА ВСТРОЕННОГО ПАКА УРОВНЕЙ
// ============================================
// Общий код для паков «Испытания» и «Серьёзные»: уровни пака
// попадают в «Мои уровни» один раз, повторно не дублируются.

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
      biome: item.biome,
      author: item.author || "",
      note: item.note || "",
      pack: pack.name,
      order: Number.isInteger(item.order) ? item.order : index,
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
