import { MAX_PACK_NAME } from "./level-pack.js";
import {
  LEVEL_BIOMES,
  LEVEL_LIMITS,
  normalizeLevelData,
  normalizeLevelRows,
  parseLevel
} from "./level-format.js";
import { sanitizeSettingsOverrides } from "./settings.js";
import { MUSIC_MOODS } from "./music.js";
import { normalizeAbilityFlags } from "../data/abilities.js";
import {
  getActiveAccountId,
  scopedStorageKey
} from "./accounts.js";

// ============================================
// ХРАНИЛИЩЕ ДАННЫХ
// ============================================
// Свои уровни и настройки хранятся в localStorage браузера.
// Обёртки ниже не дают игре упасть, если хранилище недоступно.

export { normalizeLevelRows };

export const STORAGE_KEYS = {
  customLevels: "platformer.customLevels.v1",
  customResults: "platformer.customResults.v1",
  testLevel: "platformer.testLevel.v1",
  sound: "platformer.sound.v1",
  audio: "platformer.audio.v1",
  music: "platformer.music.v1",
  bossProfiles: "platformer.bossProfiles.v1",
  levelSettings: "platformer.levelSettings.v1",
  progress: "platformer.progress.v1",
  editorDraft: "platformer.editorDraft.v1"
};

export const MAX_LEVEL_WIDTH = LEVEL_LIMITS.maxWidth;
export const MAX_LEVEL_HEIGHT = LEVEL_LIMITS.maxHeight;
export const CUSTOM_LEVEL_BIOMES = LEVEL_BIOMES;

function resolveStorageKey(key, accountId) {
  const id = accountId === undefined ? getActiveAccountId() : accountId;
  return scopedStorageKey(key, id);
}

export function readStorage(key, fallback, accountId) {
  if (typeof localStorage === "undefined") {
    return fallback;
  }

  try {
    const raw = localStorage.getItem(resolveStorageKey(key, accountId));

    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw);
  } catch (error) {
    console.warn("Не удалось прочитать localStorage:", error);
    return fallback;
  }
}

export function writeStorage(key, value, accountId) {
  if (typeof localStorage === "undefined") {
    return false;
  }

  try {
    localStorage.setItem(
      resolveStorageKey(key, accountId),
      JSON.stringify(value)
    );
    return true;
  } catch (error) {
    console.warn("Не удалось сохранить в localStorage:", error);
    return false;
  }
}

export function removeStorage(key, accountId) {
  if (typeof localStorage === "undefined") {
    return false;
  }

  try {
    localStorage.removeItem(resolveStorageKey(key, accountId));
    return true;
  } catch (error) {
    console.warn("Не удалось удалить из localStorage:", error);
    return false;
  }
}

function makeLevelId() {
  return "lvl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

// Приводим карту к прямоугольнику: строки одинаковой длины, только строки.
// Сама нормализация живёт в level-format.js.

export function sanitizeLevel(level) {
  const { level: clean } = parseLevel(level);

  if (!clean) {
    return null;
  }

  return {
    id: typeof level.id === "string" && level.id ? level.id : makeLevelId(),
    name: clean.name,
    rows: clean.rows,
    water: clean.water,
    biome: clean.biome,
    author: clean.author,
    note: clean.note,
    abilities: clean.abilities,
    dark: clean.dark === true,
    pack: typeof level.pack === "string"
      ? level.pack.trim().slice(0, MAX_PACK_NAME)
      : "",
    order: Number.isInteger(level.order) ? level.order : null,
    imported: level.imported === true,
    updatedAt: clean.updatedAt
  };
}

export function getCustomLevels() {
  const stored = readStorage(STORAGE_KEYS.customLevels, []);

  if (!Array.isArray(stored)) {
    return [];
  }

  return stored
    .map(sanitizeLevel)
    .filter(level => level !== null);
}

export function saveCustomLevels(levels) {
  return writeStorage(STORAGE_KEYS.customLevels, levels);
}

export function getCustomLevel(id) {
  return getCustomLevels().find(level => level.id === id) || null;
}

// Паки, которые временно убраны из игры: их уровни не показываем
// в списках, но не удаляем из localStorage.
const HIDDEN_PACK_NAMES = new Set(["Испытания"]);

export function isHiddenCustomLevel(level) {
  return Boolean(level && HIDDEN_PACK_NAMES.has(level.pack));
}

export function getVisibleCustomLevels() {
  return getCustomLevels().filter(level => !isHiddenCustomLevel(level));
}

export function saveCustomLevel(level) {
  const clean = sanitizeLevel(level);

  if (!clean) {
    return null;
  }

  const levels = getCustomLevels();
  const existingIndex = levels.findIndex(item => item.id === clean.id);

  // Если карта или слой воды изменились, старый результат прохождения
  // больше не действует.
  if (
    existingIndex >= 0 &&
    (levels[existingIndex].rows.join("\n") !== clean.rows.join("\n") ||
      (levels[existingIndex].water || []).join("\n") !==
        (clean.water || []).join("\n"))
  ) {
    deleteCustomResult(clean.id);
  }

  clean.updatedAt = Date.now();

  if (existingIndex >= 0) {
    levels[existingIndex] = clean;
  } else {
    levels.push(clean);
  }

  if (!saveCustomLevels(levels)) {
    return null;
  }

  return clean;
}

export function deleteCustomLevel(id) {
  const levels = getCustomLevels().filter(level => level.id !== id);
  const saved = saveCustomLevels(levels);

  if (saved) {
    deleteLevelSettings(`custom:${id}`);
    deleteCustomResult(id);
  }

  return saved;
}

// ============================================
// РЕЗУЛЬТАТЫ СВОИХ УРОВНЕЙ
// ============================================
// Нужны для заданий урока: пройден ли свой уровень и за сколько.

export function getCustomResults() {
  const raw = readStorage(STORAGE_KEYS.customResults, {});

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const clean = {};

  for (const [id, value] of Object.entries(raw)) {
    if (!id || !value || typeof value !== "object") {
      continue;
    }

    const rawTime = value.bestTimeFrames;
    const frames =
      rawTime === null || rawTime === undefined ? null : Number(rawTime);

    clean[id] = {
      completed: value.completed === true,
      bestTimeFrames: Number.isFinite(frames)
        ? Math.max(0, Math.floor(frames))
        : null,
      bossDefeated: value.bossDefeated === true
    };
  }

  return clean;
}

export function saveCustomResult(id, result) {
  if (!id || !result) {
    return false;
  }

  const all = getCustomResults();
  const previous = all[id] || {
    completed: false,
    bestTimeFrames: null,
    bossDefeated: false
  };

  const rawTime = result.frames;
  const frames =
    rawTime === null || rawTime === undefined ? null : Number(rawTime);
  const best = Number.isFinite(frames) ? Math.max(0, Math.floor(frames)) : null;
  const keepPrevious =
    previous.bestTimeFrames !== null &&
    (best === null || previous.bestTimeFrames <= best);

  all[id] = {
    completed: true,
    bestTimeFrames: keepPrevious ? previous.bestTimeFrames : best,
    bossDefeated: previous.bossDefeated === true || result.bossDefeated === true
  };

  return writeStorage(STORAGE_KEYS.customResults, all);
}

export function deleteCustomResult(id) {
  if (!id) {
    return false;
  }

  const all = getCustomResults();

  if (all[id] === undefined) {
    return true;
  }

  delete all[id];

  return writeStorage(STORAGE_KEYS.customResults, all);
}

// Временный уровень для кнопки «Проверить» в редакторе.
export function saveTestLevel(level) {
  const clean = sanitizeLevel(level);
  return clean ? writeStorage(STORAGE_KEYS.testLevel, clean) : false;
}

export function getTestLevel() {
  return sanitizeLevel(readStorage(STORAGE_KEYS.testLevel, null));
}

export function getSoundEnabled() {
  return readStorage(STORAGE_KEYS.sound, true) !== false;
}

export function setSoundEnabled(enabled) {
  return writeStorage(STORAGE_KEYS.sound, Boolean(enabled));
}

// Громкость музыки и эффектов: 0..1, хранится одним объектом.
function clampVolume(value, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.max(0, Math.min(1, number))
    : fallback;
}

export function getAudioVolumes() {
  const raw = readStorage(STORAGE_KEYS.audio, {});

  return {
    music: clampVolume(raw && raw.music, 0.25),
    sfx: clampVolume(raw && raw.sfx, 0.8)
  };
}

export function saveAudioVolumes(volumes) {
  const clean = {
    music: clampVolume(volumes.music, 0.25),
    sfx: clampVolume(volumes.sfx, 0.8)
  };

  return writeStorage(STORAGE_KEYS.audio, clean);
}

const MUSIC_MOOD_IDS = new Set(MUSIC_MOODS.map(mood => mood.id));

export function getMusicSettings() {
  const raw = readStorage(STORAGE_KEYS.music, {});
  const mood = raw && MUSIC_MOOD_IDS.has(raw.mood) ? raw.mood : "calm";
  const tempo = Number(raw && raw.tempo);
  const seed = Number(raw && raw.seed);

  return {
    mood,
    tempo: Number.isFinite(tempo)
      ? Math.max(60, Math.min(180, Math.round(tempo)))
      : 96,
    seed: Number.isFinite(seed) ? Math.trunc(seed) : 20261203
  };
}

export function saveMusicSettings(settings) {
  const clean = {
    mood: MUSIC_MOOD_IDS.has(settings.mood) ? settings.mood : "calm",
    tempo: Math.max(60, Math.min(180, Math.round(Number(settings.tempo) || 96))),
    seed: Math.trunc(Number(settings.seed) || 20261203)
  };

  return writeStorage(STORAGE_KEYS.music, clean);
}

// Тип и имя босса храним отдельно от числовых настроек уровня.
const BOSS_TYPES = new Set(["default", "snow", "sky", "castle", "caves", "king", "storm"]);

function getAllBossProfiles() {
  const all = readStorage(STORAGE_KEYS.bossProfiles, {});

  if (!all || typeof all !== "object" || Array.isArray(all)) {
    return {};
  }

  return all;
}

export function getBossProfile(settingsKey) {
  if (!settingsKey) {
    return null;
  }

  const all = getAllBossProfiles();
  const raw = all[settingsKey];

  if (!raw || typeof raw !== "object") {
    return null;
  }

  return {
    type: BOSS_TYPES.has(raw.type) ? raw.type : "default",
    name: typeof raw.name === "string" ? raw.name.trim().slice(0, 24) : ""
  };
}

export function saveBossProfile(settingsKey, profile) {
  if (!settingsKey) {
    return false;
  }

  const all = getAllBossProfiles();
  const clean = {
    type: BOSS_TYPES.has(profile && profile.type) ? profile.type : "default",
    name: typeof profile?.name === "string"
      ? profile.name.trim().slice(0, 24)
      : ""
  };

  all[settingsKey] = clean;

  return writeStorage(STORAGE_KEYS.bossProfiles, all);
}

export function deleteBossProfile(settingsKey) {
  if (!settingsKey) {
    return false;
  }

  const all = getAllBossProfiles();

  if (all[settingsKey] === undefined) {
    return true;
  }

  delete all[settingsKey];

  return writeStorage(STORAGE_KEYS.bossProfiles, all);
}

// ============================================
// НАСТРОЙКИ ОТДЕЛЬНЫХ УРОВНЕЙ
// ============================================
// Ключи: "builtin:0" для готовых уровней и "custom:<id>" для своих.

function getAllLevelSettings() {
  const all = readStorage(STORAGE_KEYS.levelSettings, {});

  if (!all || typeof all !== "object" || Array.isArray(all)) {
    return {};
  }

  return all;
}

export function getLevelSettings(settingsKey) {
  if (!settingsKey) {
    return null;
  }

  const all = getAllLevelSettings();

  return sanitizeSettingsOverrides(all[settingsKey]);
}

export function saveLevelSettings(settingsKey, overrides) {
  if (!settingsKey) {
    return false;
  }

  const all = getAllLevelSettings();
  const clean = sanitizeSettingsOverrides(overrides);

  if (clean) {
    all[settingsKey] = clean;
  } else {
    delete all[settingsKey];
  }

  return writeStorage(STORAGE_KEYS.levelSettings, all);
}

export function deleteLevelSettings(settingsKey) {
  if (!settingsKey) {
    return false;
  }

  const all = getAllLevelSettings();

  if (all[settingsKey] === undefined) {
    return true;
  }

  delete all[settingsKey];

  return writeStorage(STORAGE_KEYS.levelSettings, all);
}

// ============================================
// ЧЕРНОВИК РЕДАКТОРА
// ============================================
// Он спасает карту, если ученик закрыл вкладку, не нажав «Сохранить».

export function saveEditorDraft(draft) {
  if (!draft || typeof draft !== "object") {
    return false;
  }

  const data = normalizeLevelData(draft.rows, draft.water ?? null);

  if (!data.rows || !data.water) {
    return false;
  }

  return writeStorage(STORAGE_KEYS.editorDraft, {
    name: typeof draft.name === "string" && draft.name.trim()
      ? draft.name.trim().slice(0, LEVEL_LIMITS.maxName)
      : "Черновик",
    author: typeof draft.author === "string"
      ? draft.author.trim().slice(0, LEVEL_LIMITS.maxAuthor)
      : "",
    note: typeof draft.note === "string"
      ? draft.note.trim().slice(0, LEVEL_LIMITS.maxNote)
      : "",
    pack: typeof draft.pack === "string"
      ? draft.pack.trim().slice(0, MAX_PACK_NAME)
      : "",
    abilities: normalizeAbilityFlags(draft.abilities, true),
    dark: draft.dark === true,
    rows: data.rows,
    water: data.water,
    biome: CUSTOM_LEVEL_BIOMES.includes(draft.biome)
      ? draft.biome
      : "grass",
    levelId: typeof draft.levelId === "string" ? draft.levelId : null,
    updatedAt: Date.now()
  });
}

export function getEditorDraft() {
  const raw = readStorage(STORAGE_KEYS.editorDraft, null);

  if (!raw || typeof raw !== "object") {
    return null;
  }

  const data = normalizeLevelData(raw.rows, raw.water ?? null);

  if (!data.rows || !data.water) {
    return null;
  }

  return {
    name: typeof raw.name === "string" && raw.name.trim()
      ? raw.name.trim().slice(0, LEVEL_LIMITS.maxName)
      : "Черновик",
    author: typeof raw.author === "string"
      ? raw.author.trim().slice(0, LEVEL_LIMITS.maxAuthor)
      : "",
    note: typeof raw.note === "string"
      ? raw.note.trim().slice(0, LEVEL_LIMITS.maxNote)
      : "",
    pack: typeof raw.pack === "string"
      ? raw.pack.trim().slice(0, MAX_PACK_NAME)
      : "",
    abilities: normalizeAbilityFlags(raw.abilities, true),
    dark: raw.dark === true,
    rows: data.rows,
    water: data.water,
    biome: CUSTOM_LEVEL_BIOMES.includes(raw.biome)
      ? raw.biome
      : "grass",
    levelId: typeof raw.levelId === "string" ? raw.levelId : null,
    updatedAt: Number(raw.updatedAt) || 0
  };
}

export function clearEditorDraft() {
  return removeStorage(STORAGE_KEYS.editorDraft);
}
