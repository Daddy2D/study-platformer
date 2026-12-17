// ============================================
// СПРАЙТЫ
// ============================================
// Список имён и путей живёт в sprite-list.js (его читают тесты).
// Здесь картинки загружаются один раз при старте.

import { SPRITES } from "./sprite-list.js";

export { SPRITES };

export const IMAGES = {};

for (const [name, src] of Object.entries(SPRITES)) {
  const img = new Image();
  img.src = src;
  IMAGES[name] = img;
}
