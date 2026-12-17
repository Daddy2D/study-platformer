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

// Склеивает воду в вертикальные колонки и горизонтальные полосы
// с одинаковыми верхом и низом: градиент и волна рисуются один раз
// на всю толщу, без внутренних кромок и «полосок» по клеткам.
export function mergeWaterRects(waters) {
  if (!Array.isArray(waters) || waters.length === 0) {
    return [];
  }

  const cells = [];

  for (const rect of waters) {
    const size = rect.h > 0 ? rect.h : 48;

    for (let x = rect.x; x < rect.x + rect.w - 0.5; x += size) {
      cells.push({
        x,
        y: rect.y,
        w: Math.min(size, rect.x + rect.w - x),
        h: rect.h
      });
    }
  }

  const byX = new Map();

  for (const cell of cells) {
    if (!byX.has(cell.x)) {
      byX.set(cell.x, []);
    }

    byX.get(cell.x).push(cell);
  }

  const columns = [];

  for (const list of byX.values()) {
    list.sort((a, b) => a.y - b.y);

    const merged = [];

    for (const cell of list) {
      const last = merged[merged.length - 1];

      if (
        last &&
        Math.abs(last.y + last.h - cell.y) < 0.5 &&
        last.w === cell.w
      ) {
        last.h += cell.h;
      } else {
        merged.push({ ...cell });
      }
    }

    columns.push(...merged);
  }

  columns.sort((a, b) => a.y - b.y || a.x - b.x);
  const result = [];

  for (const column of columns) {
    const last = result.find(
      item =>
        Math.abs(item.y - column.y) < 0.5 &&
        Math.abs(item.h - column.h) < 0.5 &&
        item.w === column.w &&
        Math.abs(item.x + item.w - column.x) < 0.5
    );

    if (last) {
      last.w += column.w;
    } else {
      result.push({ ...column });
    }
  }

  return result;
}

export function drawWater(ctx, waters, kit, timeMs, reducedMotion = false) {
  if (!Array.isArray(waters) || waters.length === 0) {
    return;
  }

  const water = { ...DEFAULT_WATER, ...(kit?.water || {}) };
  const time = reducedMotion ? 0 : timeMs || 0;
  const merged = mergeWaterRects(waters);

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
