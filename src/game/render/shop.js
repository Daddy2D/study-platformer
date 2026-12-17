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

export function drawShop(ctx, width, height, view, shopIndex, bank) {
  const C = getUiPalette();
  const panelW = Math.min(width - 120, 740);
  const panelH = 446;
  const x = (width - panelW) / 2;
  const y = (height - panelH) / 2;

  ctx.save();

  // Затемнение фона
  ctx.fillStyle = withAlpha(C.bg, 0.82);
  ctx.fillRect(0, 0, width, height);

  // Панель
  ctx.fillStyle = C.surface;
  roundedRect(ctx, x, y, panelW, panelH, 18);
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
  ctx.font = uiFont(17, "800");
  ctx.fillStyle = C.fg;
  ctx.fillText(`Копилка: ${bank}`, x + panelW - 32, y + 48);

  const rowH = 62;
  const rowW = panelW - 40;
  let rowY = y + 76;

  view.forEach((row, index) => {
    const selected = index === shopIndex;

    if (selected) {
      ctx.fillStyle = C.surfaceWarm;
      roundedRect(ctx, x + 20, rowY, rowW, rowH - 6, 10);
      ctx.fill();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const midY = rowY + (rowH - 6) / 2;

    ctx.textAlign = "left";
    ctx.fillStyle = C.fg;
    ctx.font = uiFont(17, "800");
    ctx.fillText(row.name, x + 40, midY - 3, rowW * 0.34);

    ctx.font = uiFont(12, "600");
    ctx.fillStyle = C.fg2;
    ctx.fillText(row.description, x + 40, midY + 17, rowW * 0.45);

    // Пипсы уровней
    ctx.font = uiFont(16, "800");
    ctx.fillStyle = selected ? C.accent : C.muted;
    const pips = "●".repeat(row.level) + "○".repeat(row.maxLevel - row.level);
    ctx.fillText(pips, x + panelW - 290, midY + 6);

    // Цена или статус
    ctx.textAlign = "right";
    ctx.font = uiFont(16, "800");

    if (row.isMax) {
      ctx.fillStyle = C.muted;
      ctx.fillText("Максимум", x + panelW - 40, midY + 6);
    } else {
      ctx.fillStyle = row.canBuy ? C.fg : C.muted;
      ctx.fillText(String(row.cost), x + panelW - 40, midY + 6);
    }

    rowY += rowH;
  });

  ctx.textAlign = "center";
  ctx.font = uiFont(13, "600");
  ctx.fillStyle = C.fg2;
  ctx.fillText(
    "↑ ↓ — выбор   Enter — купить   Esc — выйти",
    x + panelW / 2,
    y + panelH - 18
  );

  ctx.restore();
}
