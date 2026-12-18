// ============================================
// ГРОЗА: МОЛНИИ В ГРОЗОВОМ КРАЕ
// ============================================
// Чистая логика вспышек: таймер до удара, кадры вспышки и яркость.
// Вспышки редкие и плавные — без частого стробирования.

export const LIGHTNING = {
  firstDelayFrames: 240,
  periodFrames: 600,
  flashFrames: 16
};

export function createLightningState(enabled = false) {
  return {
    timer: enabled ? LIGHTNING.firstDelayFrames : 0,
    flash: 0,
    seed: 1
  };
}

export function stepLightning(current, enabled = true) {
  const seed = Math.max(1, Math.trunc(Number(current?.seed) || 1));

  if (!enabled) {
    return { timer: 0, flash: 0, seed, struck: false };
  }

  let timer = Math.max(0, Math.trunc(Number(current?.timer) || 0) - 1);
  let flash = Math.max(0, Math.trunc(Number(current?.flash) || 0) - 1);
  let nextSeed = seed;
  let struck = false;

  if (timer <= 0) {
    timer = LIGHTNING.periodFrames;
    flash = LIGHTNING.flashFrames;
    nextSeed = (seed * 16807 + 11) % 2147483647;
    struck = true;
  }

  return { timer, flash, seed: nextSeed, struck };
}

export function getLightningBrightness(flash) {
  if (!Number.isFinite(flash) || flash <= 0) {
    return 0;
  }

  const total = LIGHTNING.flashFrames;
  const progress = 1 - Math.min(1, flash / total);

  if (progress <= 0.18) {
    return Math.min(1, progress / 0.18);
  }

  const fade = (progress - 0.18) / 0.82;
  return Math.max(0, (1 - fade) * (1 - fade));
}
