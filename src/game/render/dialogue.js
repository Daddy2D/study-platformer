// ============================================
// ПАНЕЛЬ ДИАЛОГА
// ============================================
// Нижняя карточка с именем говорящего, текстом и подсказкой.
// Принимает ctx параметром, поэтому не зависит от core/canvas.js.

import { getUiPalette, uiFont, withAlpha } from "../../core/ui-palette.js";

const startedAt = new WeakMap();

function getStartTime(dialogue, nowMs) {
  if (!startedAt.has(dialogue)) {
    startedAt.set(dialogue, nowMs);
  }

  return startedAt.get(dialogue);
}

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

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;

    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

export function drawDialogue(
  ctx,
  canvasWidth,
  canvasHeight,
  dialogue,
  nowMs,
  reducedMotion = false
) {
  if (!dialogue) {
    return;
  }

  const C = getUiPalette();
  const panelWidth = Math.min(canvasWidth - 120, 760);
  const panelHeight = 132;
  const x = (canvasWidth - panelWidth) / 2;
  const y = canvasHeight - panelHeight - 22;

  ctx.save();

  ctx.fillStyle = withAlpha(C.surface, 0.97);
  roundedRect(ctx, x, y, panelWidth, panelHeight, 16);
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Цветная полоска слева
  ctx.fillStyle = C.accent;
  roundedRect(ctx, x + 14, y + 16, 5, panelHeight - 32, 3);
  ctx.fill();

  const textX = x + 34;
  const textWidth = panelWidth - 60;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.fg;
  ctx.font = uiFont(15, "800");
  ctx.fillText(dialogue.speaker || "", textX, y + 34, textWidth);

  const line = dialogue.lines[dialogue.index] || "";
  ctx.font = uiFont(15, "600");
  const lines = wrapLines(ctx, line, textWidth);
  const totalChars = line.length;
  const start = getStartTime(dialogue, nowMs);
  const visibleChars = reducedMotion
    ? totalChars
    : Math.min(totalChars, Math.floor(((nowMs - start) / 1000) * 48) + 1);

  ctx.fillStyle = C.fg2;

  let remaining = visibleChars;
  const lineHeight = 22;

  for (let index = 0; index < lines.length; index++) {
    const part = lines[index].slice(0, Math.max(0, remaining));

    if (part.length > 0) {
      ctx.fillText(part, textX, y + 64 + index * lineHeight, textWidth);
    }

    remaining -= lines[index].length;
  }

  ctx.font = uiFont(12, "600");
  ctx.fillStyle = C.muted;
  ctx.textAlign = "right";
  ctx.fillText("E / Enter — далее", x + panelWidth - 20, y + panelHeight - 14);

  ctx.restore();
}
