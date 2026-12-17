// ============================================
// СЛОЙ ВОДЫ
// ============================================
// Рисует воду поверх фона и подземных тайлов, но под объектами
// и игроком. Координаты — мировые (внутри translate камеры).

export const DEFAULT_WATER = {
  surface: "#5fd3ff",
  deep: "#145d80",
  highlight: "#e3fcff",
  foam: "#ffffff"
};

export function getWaterWave(x, timeMs, reducedMotion = false) {
  if (reducedMotion) {
    return 0;
  }

  return Math.sin((timeMs || 0) / 520 + x / 46) * 2.2;
}

export function drawWater(ctx, waters, kit, timeMs, reducedMotion = false) {
  if (!Array.isArray(waters) || waters.length === 0) {
    return;
  }

  const water = { ...DEFAULT_WATER, ...(kit?.water || {}) };
  const time = reducedMotion ? 0 : timeMs || 0;

  // Склеиваем соседние по вертикали отрезки в общую толщу воды,
  // чтобы градиент был плавным, а не полосатым по клеткам.
  const sorted = [...waters].sort((a, b) => a.x - b.x || a.y - b.y);
  const merged = [];

  for (const rect of sorted) {
    const neighbor = merged.find(
      item =>
        item.x === rect.x &&
        item.w === rect.w &&
        (Math.abs(item.y + item.h - rect.y) < 0.5 ||
          Math.abs(rect.y + rect.h - item.y) < 0.5)
    );

    if (neighbor) {
      const top = Math.min(neighbor.y, rect.y);
      const bottom = Math.max(neighbor.y + neighbor.h, rect.y + rect.h);
      neighbor.y = top;
      neighbor.h = bottom - top;
    } else {
      merged.push({ ...rect });
    }
  }

  for (const rect of merged) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    const gradient = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);

    gradient.addColorStop(0, water.surface);
    gradient.addColorStop(1, water.deep);
    ctx.fillStyle = gradient;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Волнистая кромка у поверхности.
    ctx.strokeStyle = water.highlight;
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let px = 0; px <= rect.w; px += 12) {
      const waveY =
        rect.y + 3 + getWaterWave(rect.x + px, time, reducedMotion);

      if (px === 0) {
        ctx.moveTo(rect.x + px, waveY);
      } else {
        ctx.lineTo(rect.x + px, waveY);
      }
    }

    ctx.stroke();

    // Пузырьки: немного, положение детерминировано координатами.
    const count = Math.min(3, Math.max(1, Math.floor(rect.w / 72)));

    ctx.fillStyle = water.foam;
    ctx.globalAlpha = 0.45;

    for (let index = 0; index < count; index++) {
      const seed = ((rect.x * 13 + rect.y * 7 + index * 53) % 89) / 89;
      const bx = rect.x + 12 + seed * Math.max(1, rect.w - 24);
      const drift = reducedMotion
        ? 0
        : Math.sin(time / 700 + index * 1.7) * 3;
      const by =
        rect.y +
        rect.h -
        10 -
        ((seed * 37 + index * 11) % Math.max(1, rect.h - 16));

      ctx.beginPath();
      ctx.arc(bx + drift, by, 2.2 + (index % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
