// ============================================
// ОТРИСОВКА АКТИВНОГО СКИНА ГЕРОЯ
// ============================================
// Скин 16×16 превращается в маленький offscreen-канвас и кэшируется.
// Без активного скина возвращаем null — тогда рисуется обычный player.svg.

import {
  ACTIVE_SKIN_STORAGE_KEY,
  SKIN_COLOR_BY_KEY,
  SKIN_SIZE,
  SKIN_STORAGE_KEY,
  getActiveSkin
} from "../core/skins.js";

const CHECK_INTERVAL_MS = 1000;

let cachedCanvas = null;
let cachedSignature = "";
let lastCheck = 0;

function buildSkinCanvas(skin) {
  if (typeof document === "undefined") {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = SKIN_SIZE;
  canvas.height = SKIN_SIZE;
  const ctx = canvas.getContext("2d");

  for (let y = 0; y < SKIN_SIZE; y++) {
    const row = skin.pixels[y] || "";

    for (let x = 0; x < SKIN_SIZE; x++) {
      const color = SKIN_COLOR_BY_KEY[row[x]];

      if (!color) {
        continue;
      }

      ctx.fillStyle = color.hex;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return canvas;
}

export function clearSkinCache() {
  cachedCanvas = null;
  cachedSignature = "";
  lastCheck = 0;
}

export function getActiveSkinCanvas() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  const now = Date.now();

  if (now - lastCheck < CHECK_INTERVAL_MS) {
    return cachedCanvas;
  }

  lastCheck = now;

  const skin = getActiveSkin();

  if (!skin) {
    cachedCanvas = null;
    cachedSignature = "";
    return null;
  }

  const signature =
    skin.id + "|" + skin.updatedAt + "|" + skin.pixels.join("\n");

  if (signature !== cachedSignature) {
    cachedCanvas = buildSkinCanvas(skin);
    cachedSignature = signature;
  }

  return cachedCanvas;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", event => {
    if (
      !event.key ||
      event.key === SKIN_STORAGE_KEY ||
      event.key === ACTIVE_SKIN_STORAGE_KEY
    ) {
      clearSkinCache();
    }
  });
}
