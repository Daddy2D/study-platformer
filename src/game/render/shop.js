// ============================================
// ЛАВКА СМОТРИТЕЛЯ
// ============================================
// Оверлей поверх хаба: список апгрейдов, цены, копилка.

import { getUiPalette, uiFont, withAlpha } from "../../core/ui-palette.js";

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const ROW_HEIGHT = 62;
const PANEL_HEIGHT = 446;

function coinWord(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return "монета";
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return "монеты";
  }

  return "монет";
}

// Геометрия лавки — одна для отрисовки и для кликов/тапов.
export function getShopLayout(width, height, rowCount = 5) {
  const panelW = Math.min(width - 120, 740);
  const x = (width - panelW) / 2;
  const y = (height - PANEL_HEIGHT) / 2;
  const rows = [];

  for (let index = 0; index < rowCount; index++) {
    rows.push({
      x: x + 20,
      y: y + 76 + index * ROW_HEIGHT,
      w: panelW - 40,
      h: ROW_HEIGHT - 6,
      index
    });
  }

  return {
    panel: { x, y, w: panelW, h: PANEL_HEIGHT },
    rows,
    close: { x: x + panelW - 50, y: y + 10, w: 36, h: 32 }
  };
}

export function drawShop(ctx, width, height, view, shopIndex, bank) {
  const C = getUiPalette();
  const layout = getShopLayout(width, height, view.length);
  const { panel, close } = layout;
  const panelW = panel.w;
  const x = panel.x;
  const y = panel.y;

  ctx.save();

  // Затемнение фона
  ctx.fillStyle = withAlpha(C.bg, 0.82);
  ctx.fillRect(0, 0, width, height);

  // Панель
  ctx.fillStyle = C.surface;
  roundedRect(ctx, x, y, panelW, PANEL_HEIGHT, 18);
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.fg;
  ctx.font = uiFont(24, "800");
  ctx.fillText("Лавка Смотрителя", x + 32, y + 50);

  ctx.textAlign = "right";
  ctx.font = uiFont(16, "800");
  ctx.fillStyle = C.fg;
  ctx.fillText(`Копилка: ${bank}`, x + panelW - 60, y + 48);

  layout.rows.forEach((rect, index) => {
    const row = view[index];

    if (!row) {
      return;
    }

    const selected = index === shopIndex;
    const rowW = rect.w;

    if (selected) {
      ctx.fillStyle = C.surfaceWarm;
      roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const rowY = rect.y;
    const midY = rowY + rect.h / 2;

    ctx.textAlign = "left";
    ctx.fillStyle = row.locked ? C.muted : C.fg;
    ctx.font = uiFont(17, "800");
    ctx.fillText(row.name, x + 40, midY - 3, rowW * 0.34);

    ctx.font = uiFont(12, "600");
    ctx.fillStyle = C.fg2;
    ctx.fillText(
      row.locked ? row.unlockHint : row.description,
      x + 40,
      midY + 17,
      rowW * 0.52
    );

    // Пипсы уровней
    ctx.font = uiFont(16, "800");
    ctx.fillStyle = selected ? C.accent : C.muted;
    const pips = "●".repeat(row.level) + "○".repeat(row.maxLevel - row.level);
    ctx.fillText(pips, x + panelW - 290, midY + 6);

    // Цена или статус
    ctx.textAlign = "right";
    ctx.font = uiFont(16, "800");

    if (row.locked) {
      ctx.fillStyle = C.muted;
      ctx.fillText("Закрыто", x + panelW - 40, midY + 6);
    } else if (row.isMax) {
      ctx.fillStyle = C.muted;
      ctx.fillText("Максимум", x + panelW - 40, midY + 6);
    } else {
      ctx.fillStyle = row.canBuy ? C.fg : C.muted;
      ctx.fillText(String(row.cost), x + panelW - 40, midY + 6);
    }
  });

  const selectedRow = view[shopIndex];
  const hint =
    selectedRow &&
    !selectedRow.locked &&
    !selectedRow.isMax &&
    selectedRow.shortfall > 0
      ? `Не хватает ${selectedRow.shortfall} ${coinWord(selectedRow.shortfall)} до покупки.`
      : "↑ ↓ / клик — выбор · Enter — купить";

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = uiFont(13, "600");
  ctx.fillStyle = C.fg2;
  ctx.fillText(hint, x + 32, y + PANEL_HEIGHT - 24);

  // Кнопка закрытия сверху справа: не перекрывается кнопками телефона.
  ctx.fillStyle = C.surfaceWarm;
  roundedRect(ctx, close.x, close.y, close.w, close.h, 8);
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = C.fg;
  ctx.font = uiFont(20, "800");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("×", close.x + close.w / 2, close.y + close.h / 2);

  ctx.restore();
}
