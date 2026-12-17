// ============================================
// ВОДА И ПЛАВАНИЕ
// ============================================
// Node-безопасный модуль: сбор прямоугольников воды из карты,
// проверка попадания и чистая вертикальная физика пловца.

// Склеивает соседние клетки "~" в горизонтальные отрезки по рядам.
export function buildWaterRects(rows, tileSize = 48) {
  const rects = [];

  if (!Array.isArray(rows) || !(tileSize > 0)) {
    return rects;
  }

  for (let y = 0; y < rows.length; y++) {
    const row = String(rows[y] ?? "");
    let start = -1;

    for (let x = 0; x <= row.length; x++) {
      const isWater = row[x] === "~";

      if (isWater && start === -1) {
        start = x;
      } else if (!isWater && start !== -1) {
        rects.push({
          x: start * tileSize,
          y: y * tileSize,
          w: (x - start) * tileSize,
          h: tileSize
        });
        start = -1;
      }
    }
  }

  return rects;
}

export function isInWater(rect, waters) {
  if (!rect || !Array.isArray(waters)) {
    return false;
  }

  return waters.some(
    water =>
      rect.x < water.x + water.w &&
      rect.x + rect.w > water.x &&
      rect.y < water.y + water.h &&
      rect.y + rect.h > water.y
  );
}

export function getSwimMaxSpeed(settings) {
  return settings.playerMaxSpeed * settings.swimSpeedFactor;
}

// Один шаг вертикальной скорости в воде: гребок вверх/вниз,
// подъёмная сила (buoyancy), вязкость и ограничение скорости.
export function stepSwimVelocity(vy, verticalInput, settings) {
  const next =
    (vy + (verticalInput || 0) * settings.swimAccel + settings.swimBuoyancy) *
    settings.swimDrag;

  return Math.max(settings.swimMaxUp, Math.min(settings.swimMaxFall, next));
}
