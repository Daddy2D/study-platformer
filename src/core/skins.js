// ============================================
// СКИНЫ ГЕРОЯ (локальные)
// ============================================
// Скин — пиксельная сетка 16×16 из фиксированной палитры.
// Хранится только в localStorage этого браузера.

import { readStorage, writeStorage } from "./storage.js";

export const SKIN_SIZE = 16;
export const ORIGINAL_SKIN_ID = "original";
export const SKIN_STORAGE_KEY = "platformer.skins.v1";
export const ACTIVE_SKIN_STORAGE_KEY = "platformer.activeSkin.v1";
export const MAX_SKINS = 30;
const MAX_NAME = 24;
const MAX_CODE = 4000;

export const SKIN_COLORS = [
  { key: "k", name: "Тёмный", constant: "ТЁМНЫЙ", hex: "#1d1836" },
  { key: "b", name: "Синий", constant: "СИНИЙ", hex: "#2f86cf" },
  { key: "l", name: "Небо", constant: "НЕБО", hex: "#7fd0ff" },
  { key: "y", name: "Золото", constant: "ЗОЛОТО", hex: "#ffd23d" },
  { key: "o", name: "Оранжевый", constant: "ОРАНЖЕВЫЙ", hex: "#f2a64a" },
  { key: "s", name: "Кожа", constant: "КОЖА", hex: "#f5c99b" },
  { key: "w", name: "Белый", constant: "БЕЛЫЙ", hex: "#ffffff" },
  { key: "g", name: "Серый", constant: "СЕРЫЙ", hex: "#8b95a5" },
  { key: "r", name: "Красный", constant: "КРАСНЫЙ", hex: "#e5484d" },
  { key: "v", name: "Сиреневый", constant: "СИРЕНЕВЫЙ", hex: "#7b5cc7" },
  { key: "e", name: "Зелёный", constant: "ЗЕЛЁНЫЙ", hex: "#2e9d57" },
  { key: "n", name: "Коричневый", constant: "КОРИЧНЕВЫЙ", hex: "#8a5a2b" }
];

export const SKIN_COLOR_BY_KEY = Object.fromEntries(
  SKIN_COLORS.map(color => [color.key, color])
);

export const SKIN_TEMPLATES = [
  { id: "hero", label: "Классический герой" },
  { id: "robot", label: "Робот" },
  { id: "cat", label: "Кот" },
  { id: "empty", label: "Пустой" }
];

export const SKIN_TEMPLATE_ROWS = {
  hero: [
    "................",
    "......kkkk......",
    ".....kbbbbk.....",
    "....kbbllbbk....",
    "....kbbbbbbk....",
    "....kbssssbk....",
    "....kbksskbk....",
    "....kbssssbk....",
    ".....kssssk.....",
    "..kkyyyyyyyykk..",
    "..kbbbbbbbbbbk..",
    "..kbkbbbbbbkbk..",
    "..kbkbbbbbbkbk..",
    "..kkkkbbbbkkkk..",
    "....kkk..kkk....",
    "...kkkk..kkkk..."
  ],
  robot: [
    "................",
    ".......kk.......",
    "......krrk......",
    ".....kkkkkk.....",
    "....kggggggk....",
    "...kggggggggk...",
    "...kgrggggrgk...",
    "...kggggggggk...",
    "....kggwwggk....",
    ".....kkkkkk.....",
    "...kggggggggk...",
    "..kggkggggkggk..",
    "..kggkggggkggk..",
    "..kkkkggggkkkk..",
    "....kkk..kkk....",
    "...kkkk..kkkk..."
  ],
  cat: [
    "................",
    "..kk........kk..",
    "..kok......kok..",
    "..kook....kook..",
    "...koooooook....",
    "..koooooooook...",
    "..kokkoookkook..",
    "..koooooooook...",
    "..kooowwwwook...",
    "...kkoooooook...",
    "....koooooook...",
    "...koooooooook..",
    "..kooooooooooook",
    "..kooooooooooook",
    "...kkookkookoo..",
    "....kkk..kkk...."
  ],
  empty: Array.from({ length: SKIN_SIZE }, () => ".".repeat(SKIN_SIZE))
};

function makeSkinId() {
  return "skin_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
}

export function normalizeSkinRows(rawRows) {
  const rows = [];

  for (let y = 0; y < SKIN_SIZE; y++) {
    const raw = Array.isArray(rawRows) ? rawRows[y] : "";
    const source = typeof raw === "string" ? raw : "";
    let row = "";

    for (let x = 0; x < SKIN_SIZE; x++) {
      const char = source[x];
      row += char && SKIN_COLOR_BY_KEY[char] ? char : ".";
    }

    rows.push(row);
  }

  return rows;
}

export function createEmptySkin(name = "Мой герой") {
  return {
    id: makeSkinId(),
    name: String(name).trim().slice(0, MAX_NAME) || "Мой герой",
    mode: "paint",
    pixels: Array.from({ length: SKIN_SIZE }, () => ".".repeat(SKIN_SIZE)),
    code: "",
    updatedAt: Date.now()
  };
}

export function createSkinFromTemplate(templateId, name) {
  const rows = SKIN_TEMPLATE_ROWS[templateId] || SKIN_TEMPLATE_ROWS.empty;
  const template = SKIN_TEMPLATES.find(item => item.id === templateId);

  return {
    id: makeSkinId(),
    name:
      String(name ?? template?.label ?? "Мой герой")
        .trim()
        .slice(0, MAX_NAME) || "Мой герой",
    mode: "paint",
    pixels: normalizeSkinRows(rows),
    code: "",
    updatedAt: Date.now()
  };
}

export function normalizeSkin(raw) {
  if (!raw || typeof raw !== "object") {
    return createEmptySkin();
  }

  const name =
    typeof raw.name === "string"
      ? raw.name.trim().slice(0, MAX_NAME) || "Мой герой"
      : "Мой герой";

  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim().slice(0, 64)
        : makeSkinId(),
    name,
    mode: raw.mode === "code" ? "code" : "paint",
    pixels: normalizeSkinRows(raw.pixels),
    code: typeof raw.code === "string" ? raw.code.slice(0, MAX_CODE) : "",
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

export function getSkinsForAccount(accountId) {
  const stored = readStorage(SKIN_STORAGE_KEY, [], accountId);

  if (!Array.isArray(stored)) {
    return [];
  }

  return stored.map(normalizeSkin);
}

export function getSkins() {
  return getSkinsForAccount(undefined);
}

export function getSkin(id) {
  return getSkins().find(skin => skin.id === id) || null;
}

export function saveSkin(skin) {
  const clean = normalizeSkin(skin);
  const skins = getSkins();
  const index = skins.findIndex(item => item.id === clean.id);

  clean.updatedAt = Date.now();

  if (index >= 0) {
    skins[index] = clean;
  } else {
    if (skins.length >= MAX_SKINS) {
      return null;
    }
    skins.push(clean);
  }

  return writeStorage(SKIN_STORAGE_KEY, skins) ? clean : null;
}

export function deleteSkin(id) {
  const skins = getSkins();
  const next = skins.filter(skin => skin.id !== id);

  if (next.length === skins.length) {
    return false;
  }

  if (!writeStorage(SKIN_STORAGE_KEY, next)) {
    return false;
  }

  if (getActiveSkinId() === id) {
    writeStorage(ACTIVE_SKIN_STORAGE_KEY, ORIGINAL_SKIN_ID);
  }

  return true;
}

export function getActiveSkinId() {
  const raw = readStorage(ACTIVE_SKIN_STORAGE_KEY, ORIGINAL_SKIN_ID);

  if (typeof raw !== "string" || !raw) {
    return ORIGINAL_SKIN_ID;
  }

  if (raw === ORIGINAL_SKIN_ID) {
    return ORIGINAL_SKIN_ID;
  }

  return getSkin(raw) ? raw : ORIGINAL_SKIN_ID;
}

export function setActiveSkinId(id) {
  const next =
    id === ORIGINAL_SKIN_ID || getSkin(id) ? id : ORIGINAL_SKIN_ID;

  writeStorage(ACTIVE_SKIN_STORAGE_KEY, next);
  return next === id;
}

export function getActiveSkin() {
  const id = getActiveSkinId();
  return id === ORIGINAL_SKIN_ID ? null : getSkin(id);
}

export function getActiveSkinForAccount(accountId) {
  const raw = readStorage(ACTIVE_SKIN_STORAGE_KEY, ORIGINAL_SKIN_ID, accountId);

  if (typeof raw !== "string" || raw === ORIGINAL_SKIN_ID) {
    return null;
  }

  return getSkinsForAccount(accountId).find(skin => skin.id === raw) || null;
}
