// ============================================
// ТАЙЛЫ: АВТОКРАЯ, ТЕНИ, ДЕКОР
// ============================================
// Чистые расчёты (маска кромок, вариант, сбор клеток) отделены
// от отрисовки, чтобы их можно было проверить в node-тестах.

import { TILE } from "../../core/settings.js";

export function collectSolidCells(solids) {
  const cells = new Set();

  for (const solid of solids) {
    const startX = Math.round(solid.x / TILE);
    const startY = Math.round(solid.y / TILE);
    const countX = Math.max(1, Math.round(solid.w / TILE));
    const countY = Math.max(1, Math.round(solid.h / TILE));

    for (let dy = 0; dy < countY; dy++) {
      for (let dx = 0; dx < countX; dx++) {
        cells.add(`${startX + dx},${startY + dy}`);
      }
    }
  }

  return cells;
}

export function getTileEdgeMask(isSolid, cx, cy) {
  return {
    top: !isSolid(cx, cy - 1),
    right: !isSolid(cx + 1, cy),
    bottom: !isSolid(cx, cy + 1),
    left: !isSolid(cx - 1, cy),
    topLeft: !isSolid(cx - 1, cy - 1),
    topRight: !isSolid(cx + 1, cy - 1),
    bottomLeft: !isSolid(cx - 1, cy + 1),
    bottomRight: !isSolid(cx + 1, cy + 1)
  };
}

export function getTileVariant(cx, cy, seed = 0) {
  let hash =
    Math.imul(cx | 0, 374761393) +
    Math.imul(cy | 0, 668265263) +
    Math.imul(seed | 0, 1442695041);

  hash = (hash ^ (hash >>> 13)) >>> 0;
  hash = Math.imul(hash, 1274126177) >>> 0;
  hash = (hash ^ (hash >>> 16)) >>> 0;

  return hash % 6;
}

function tilePath(ctx, x, y, size, radii) {
  const { topLeft, topRight, bottomRight, bottomLeft } = radii;

  ctx.beginPath();
  ctx.moveTo(x + topLeft, y);
  ctx.lineTo(x + size - topRight, y);
  if (topRight > 0) {
    ctx.quadraticCurveTo(x + size, y, x + size, y + topRight);
  }
  ctx.lineTo(x + size, y + size - bottomRight);
  if (bottomRight > 0) {
    ctx.quadraticCurveTo(x + size, y + size, x + size - bottomRight, y + size);
  }
  ctx.lineTo(x + bottomLeft, y + size);
  if (bottomLeft > 0) {
    ctx.quadraticCurveTo(x, y + size, x, y + size - bottomLeft);
  }
  ctx.lineTo(x, y + topLeft);
  if (topLeft > 0) {
    ctx.quadraticCurveTo(x, y, x + topLeft, y);
  }
  ctx.closePath();
}

export function drawSolidTile(ctx, kit, cell, mask, variant, timeMs = 0) {
  const { x, y } = cell;
  const size = TILE;
  const t = kit.tiles;
  const radius = Math.min(12, size * 0.25);

  ctx.save();
  tilePath(ctx, x, y, size, {
    topLeft: mask.top && mask.left ? radius : 0,
    topRight: mask.top && mask.right ? radius : 0,
    bottomRight: mask.bottom && mask.right ? radius : 0,
    bottomLeft: mask.bottom && mask.left ? radius : 0
  });
  ctx.clip();

  // Земля
  ctx.fillStyle = t.dirt;
  ctx.fillRect(x, y, size, size);

  // Текстурные пятна детерминированы вариантом
  ctx.fillStyle = t.dirtDark;

  for (let index = 0; index < 4; index++) {
    const px = x + 4 + ((variant * 17 + index * 13) % (size - 16));
    const py = y + 20 + ((variant * 29 + index * 19) % (size - 32));
    ctx.fillRect(px, py, 8, 5);
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fillRect(x, y + size - 7, size, 7);

  if (mask.top) {
    const band = 15;
    const sway = Math.sin(timeMs / 1400 + variant) * 0.6;

    ctx.fillStyle = t.surface;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size, y + band - 2);

    for (let step = 3; step >= 0; step--) {
      const wx = x + (size * step) / 3;
      const wave = (step % 2 === 0 ? 3 : -1) + Math.sin(variant + step) * 1.2 + sway * (step % 2);
      ctx.lineTo(wx, y + band + wave);
    }

    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.surfaceEdge;
    ctx.fillRect(x + 3, y + 1, size - 6, 4);

    // Травинки / мох по кромке
    for (let index = 0; index < 4; index++) {
      const bx = x + 5 + ((variant * 11 + index * 11) % (size - 10));
      const bh = 4 + ((variant + index) % 3) * 2;

      ctx.fillRect(bx, y + band - 3, 2, bh);
    }
  } else {
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    ctx.fillRect(x, y, size, 7);
  }

  if (mask.left) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(x, y, 3, size);
  }

  if (mask.right) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(x + size - 5, y, 5, size);
  }

  if (mask.bottom) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.fillRect(x, y + size - 6, size, 6);
  }

  ctx.restore();

  // Тень под выступом
  if (mask.bottom) {
    const gradient = ctx.createLinearGradient(0, y + size, 0, y + size + 14);

    gradient.addColorStop(0, "rgba(8, 18, 10, 0.26)");
    gradient.addColorStop(1, "rgba(8, 18, 10, 0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(x + 4, y + size, size - 8, 14);
  }
}

function drawFlower(ctx, kit, x, y, color) {
  const t = kit.tiles;

  ctx.fillStyle = t.surfaceEdge;
  ctx.fillRect(x - 1, y - 8, 2, 8);
  ctx.fillStyle = color;

  for (let index = 0; index < 4; index++) {
    const angle = (Math.PI / 2) * index;

    ctx.beginPath();
    ctx.arc(
      x + Math.cos(angle) * 3.2,
      y - 10 + Math.sin(angle) * 3.2,
      2.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(x, y - 10, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawGrassTuft(ctx, kit, x, y) {
  ctx.fillStyle = kit.tiles.surfaceEdge;

  for (let index = 0; index < 3; index++) {
    ctx.beginPath();
    ctx.moveTo(x - 5 + index * 5, y);
    ctx.lineTo(x - 2 + index * 5, y - 7 - (index % 2) * 3);
    ctx.lineTo(x + index * 5 - 1, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStone(ctx, kit, x, y) {
  ctx.fillStyle = kit.id === "forest" ? "#6f6c62" : "#a7a39a";
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 5, 3, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMushroom(ctx, kit, x, y) {
  ctx.fillStyle = "#f2e8d0";
  ctx.fillRect(x - 2, y - 7, 4, 7);
  ctx.fillStyle = "#d8654f";
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 7, 4.5, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#ffe9d8";
  ctx.beginPath();
  ctx.arc(x - 3, y - 9.5, 1.3, 0, Math.PI * 2);
  ctx.arc(x + 3, y - 10, 1.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawFern(ctx, kit, x, y) {
  const t = kit.tiles;

  ctx.strokeStyle = t.surfaceEdge;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";

  for (const direction of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + direction * 6, y - 8, x + direction * 11, y - 5);
    ctx.stroke();
  }
}

function drawLeaf(ctx, kit, x, y) {
  ctx.fillStyle = kit.tiles.accent;
  ctx.save();
  ctx.translate(x, y - 3);
  ctx.rotate(-0.4);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrystal(ctx, kit, x, y) {
  const t = kit.tiles;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = t.accent;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(5, -5);
  ctx.lineTo(2, 0);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = t.surfaceEdge;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-1, -10);
  ctx.lineTo(-2, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.fillRect(-1, -13, 2, 5);
  ctx.restore();
}

function drawGlowshroom(ctx, kit, x, y) {
  const t = kit.tiles;

  ctx.fillStyle = t.surfaceEdge;
  ctx.fillRect(x - 1.5, y - 7, 3, 7);
  ctx.fillStyle = t.accent;
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 6.5, 4, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.arc(x - 2, y - 9.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoss(ctx, kit, x, y) {
  ctx.fillStyle = kit.tiles.surface;
  for (let index = 0; index < 3; index++) {
    ctx.beginPath();
    ctx.arc(x - 5 + index * 5, y - 2 - (index % 2) * 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnowPile(ctx, kit, x, y) {
  ctx.fillStyle = kit.tiles.surface;
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 11, 5, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = kit.tiles.surfaceEdge;
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 5, 6, 2.4, 0, Math.PI, 0);
  ctx.fill();
}

function drawIce(ctx, kit, x, y) {
  ctx.fillStyle = kit.tiles.accent;
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x + 6, y - 2);
  ctx.lineTo(x + 3, y);
  ctx.lineTo(x - 4, y);
  ctx.lineTo(x - 7, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 12);
  ctx.lineTo(x + 2, y - 5);
  ctx.lineTo(x - 2, y - 4);
  ctx.closePath();
  ctx.fill();
}

function drawPine(ctx, kit, x, y) {
  ctx.fillStyle = "#4e7d6b";
  for (let tier = 0; tier < 3; tier++) {
    const spread = 9 - tier * 2;

    ctx.beginPath();
    ctx.moveTo(x - spread, y - 4 - tier * 6);
    ctx.lineTo(x, y - 18 - tier * 4);
    ctx.lineTo(x + spread, y - 4 - tier * 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#6b4a32";
  ctx.fillRect(x - 1.5, y - 4, 3, 4);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(x, y - 19, 3, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawDecorItem(ctx, kit, kind, x, y) {
  switch (kind) {
    case "torch": {
      ctx.fillStyle = "#6b4a32";
      ctx.fillRect(x - 2, y - 16, 4, 16);
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.arc(x, y - 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(x, y - 21, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "banner": {
      ctx.fillStyle = "#5a2a33";
      ctx.fillRect(x - 7, y - 26, 14, 22);
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 4);
      ctx.lineTo(x, y + 2);
      ctx.lineTo(x + 7, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c05a5a";
      ctx.fillRect(x - 2, y - 20, 4, 10);
      break;
    }
    case "window": {
      ctx.fillStyle = "#3a3244";
      ctx.fillRect(x - 7, y - 24, 14, 20);
      ctx.fillStyle = "#ffd27f";
      ctx.fillRect(x - 4, y - 21, 8, 14);
      ctx.fillStyle = "#3a3244";
      ctx.fillRect(x - 1, y - 21, 2, 14);
      ctx.fillRect(x - 4, y - 15, 8, 2);
      break;
    }
    case "cloud": {
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(x - 8, y - 7, 7, 0, Math.PI * 2);
      ctx.arc(x, y - 10, 9, 0, Math.PI * 2);
      ctx.arc(x + 9, y - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "waterfall": {
      ctx.fillStyle = "rgba(184, 235, 255, 0.78)";
      ctx.fillRect(x - 5, y, 10, 22);
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fillRect(x - 2, y + 3, 3, 17);
      break;
    }
    case "flower":
      drawFlower(ctx, kit, x, y, kit.tiles.accent);
      break;
    case "snowpile":
      drawSnowPile(ctx, kit, x, y);
      break;
    case "ice":
      drawIce(ctx, kit, x, y);
      break;
    case "pine":
      drawPine(ctx, kit, x, y);
      break;
    case "crystal":
      drawCrystal(ctx, kit, x, y);
      break;
    case "glowshroom":
      drawGlowshroom(ctx, kit, x, y);
      break;
    case "moss":
      drawMoss(ctx, kit, x, y);
      break;
    case "grass":
    case "clover":
      drawGrassTuft(ctx, kit, x, y);
      break;
    case "stone":
      drawStone(ctx, kit, x, y);
      break;
    case "mushroom":
      drawMushroom(ctx, kit, x, y);
      break;
    case "fern":
    case "root":
      drawFern(ctx, kit, x, y);
      break;
    case "leaf":
      drawLeaf(ctx, kit, x, y);
      break;
    default:
      break;
  }
}

// Какой вид декора достанется чётному варианту клетки.
export function getDecorKind(decor, variant) {
  if (!Array.isArray(decor) || decor.length === 0 || variant % 2 !== 0) {
    return null;
  }

  return decor[Math.floor(variant / 2) % decor.length];
}

// Декор рисуется только на открытых верхних клетках (mask.top).
export function drawSolidDecor(ctx, kit, cell, variant) {
  const decor = kit.tiles.decor || [];
  const kind = getDecorKind(decor, variant);

  if (!kind) {
    return;
  }
  const cx = Math.round(cell.x / TILE);
  const offsetSeed = (cx * 7 + variant * 3) % 34;
  const x = cell.x + 8 + offsetSeed;
  const y = cell.y + 3;

  ctx.save();
  drawDecorItem(ctx, kit, kind, x, y);
  ctx.restore();
}
