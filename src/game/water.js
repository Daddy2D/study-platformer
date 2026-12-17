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

// Вода уровня: отдельный слой water плюс легаси-~ в rows.
// Клетка земли G перекрывает воду слоя (внутри земли воды нет).
export function buildWaterRectsFromLevel(rows, water, tileSize = 48) {
  if (!Array.isArray(rows) || rows.length === 0 || !(tileSize > 0)) {
    return [];
  }

  const widths = rows.map(row => String(row ?? "").length);
  const width = Math.max(0, ...widths);
  const synthetic = [];

  for (let y = 0; y < rows.length; y++) {
    const mapRow = String(rows[y] ?? "");
    const waterRow = Array.isArray(water) ? String(water[y] ?? "") : "";
    let line = "";

    for (let x = 0; x < width; x++) {
      const mapChar = mapRow[x] ?? ".";
      const wet =
        mapChar === "~" || (waterRow[x] === "~" && mapChar !== "G");

      line += wet ? "~" : ".";
    }

    synthetic.push(line);
  }

  return buildWaterRects(synthetic, tileSize);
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
export function stepSwimVelocity(
  vy,
  verticalInput,
  settings,
  outOfBreath = false
) {
  const buoyancy = outOfBreath
    ? settings.swimSinkAccel ?? 0.42
    : settings.swimBuoyancy;
  const next =
    (vy + (verticalInput || 0) * settings.swimAccel + buoyancy) *
    settings.swimDrag;

  return Math.max(settings.swimMaxUp, Math.min(settings.swimMaxFall, next));
}
