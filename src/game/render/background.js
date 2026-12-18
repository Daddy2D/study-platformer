// ============================================
// ФОН И ПОГОДА
// ============================================
// Небо, светило, слои параллакса и погода по биом-киту.
// Функции принимают ctx и не зависят от core/canvas.js.

function pseudo(index, salt = 0) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawSky(ctx, kit, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, kit.sky.top);
  gradient.addColorStop(0.55, kit.sky.middle);
  gradient.addColorStop(1, kit.sky.bottom);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawStars(ctx, kit, width, height, timeMs, reducedMotion) {
  if (!kit.sky.stars) {
    return;
  }

  for (let index = 0; index < 46; index++) {
    const x = pseudo(index, 1) * width;
    const y = pseudo(index, 2) * height * 0.55;
    const size = 1 + pseudo(index, 3) * 1.6;
    const twinkle = reducedMotion
      ? 0.75
      : 0.55 + 0.35 * Math.sin(timeMs / 700 + index);

    ctx.fillStyle = `rgba(255, 248, 225, ${Math.max(0.2, twinkle)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSun(ctx, kit, width, height) {
  const x = width * kit.sky.sunX;
  const y = height * kit.sky.sunY;
  const radius = kit.sky.sunRadius;

  const glow = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 3.4);
  glow.addColorStop(0, kit.sky.sunGlow);
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = kit.sky.sunColor;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const baseY = height * 0.72 - camY * layer.factor * 0.3;

  ctx.fillStyle = layer.color;
  ctx.beginPath();
  ctx.moveTo(0, height);

  for (let x = 0; x <= width + 24; x += 24) {
    const worldX = x + shift;
    const y =
      baseY +
      Math.sin(worldX * 0.004) * height * 0.08 +
      Math.sin(worldX * 0.011) * height * 0.03;

    ctx.lineTo(x, y);
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (layer.accent) {
    ctx.fillStyle = layer.accent;

    for (let index = 0; index < 7; index++) {
      const worldX = index * 260 + 60;
      const x = ((worldX - shift) % (width + 300) + width + 300) % (width + 300) - 150;
      const y =
        baseY +
        Math.sin(worldX * 0.004) * height * 0.08 +
        Math.sin(worldX * 0.011) * height * 0.03;

      ctx.beginPath();
      ctx.ellipse(x, y + 6, 90, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTrees(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const wrap = width + 260;
  const baseY = height * 0.86 - camY * layer.factor * 0.2;

  for (let index = 0; index < 9; index++) {
    const worldX = index * 190 + pseudo(index, 4) * 90;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 130;
    const treeHeight = 120 + pseudo(index, 5) * 90;
    const trunkWidth = 12 + pseudo(index, 6) * 8;

    ctx.fillStyle = layer.accent || layer.color;
    ctx.fillRect(x - trunkWidth / 2, baseY - treeHeight * 0.55, trunkWidth, treeHeight * 0.6);

    ctx.fillStyle = layer.color;

    for (let blob = 0; blob < 4; blob++) {
      const bx = x + (pseudo(index * 7 + blob, 7) - 0.5) * 70;
      const by = baseY - treeHeight * 0.6 - blob * 18;
      const radius = 34 + pseudo(index * 11 + blob, 8) * 24;

      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawClouds(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  const drift = reducedMotion ? 0 : timeMs * 0.006;
  const wrap = width + 340;

  for (let index = 0; index < 6; index++) {
    const worldX = index * 230 + pseudo(index, 9) * 100;
    const x = ((worldX - camX * layer.factor + drift) % wrap + wrap) % wrap - 170;
    const y = height * 0.12 + pseudo(index, 10) * height * 0.28 - camY * layer.factor * 0.2;
    const scale = 0.7 + pseudo(index, 11) * 0.8;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.ellipse(x, y, 58 * scale, 24 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * scale, y + 6 * scale, 40 * scale, 20 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 42 * scale, y + 8 * scale, 36 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrunks(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  const shift = camX * layer.factor;
  const wrap = width + 360;

  for (let index = 0; index < 7; index++) {
    const worldX = index * 260 + pseudo(index, 12) * 120;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 180;
    const trunkWidth = 46 + pseudo(index, 13) * 46;

    ctx.fillStyle = layer.color;
    ctx.fillRect(x, 0, trunkWidth, height);

    ctx.fillStyle = layer.accent;

    for (let band = 0; band < 6; band++) {
      const y = band * height * 0.18 + 40 + pseudo(index * 9 + band, 14) * 40;
      ctx.fillRect(x + 6, y, trunkWidth - 12, 8);
    }

    // Ветка с листвой
    const branchY = height * 0.22 + pseudo(index, 15) * height * 0.2;
    const direction = index % 2 === 0 ? 1 : -1;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x + trunkWidth / 2, branchY);
    ctx.lineTo(x + trunkWidth / 2 + direction * 120, branchY - 34);
    ctx.lineTo(x + trunkWidth / 2 + direction * 120, branchY - 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = layer.accent;

    for (let blob = 0; blob < 3; blob++) {
      const bx = x + trunkWidth / 2 + direction * (70 + blob * 36);
      const by = branchY - 36 - blob * 10;

      ctx.beginPath();
      ctx.arc(bx, by, 26 + pseudo(index + blob, 16) * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Лёгкие лучи света сквозь кроны.
  if (!reducedMotion) {
    const rayShift = (timeMs * 0.004) % 80;

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = "#fff7c8";

    for (let index = 0; index < 4; index++) {
      const x = ((index * 300 + rayShift - shift * 0.4) % (width + 240) + width + 240) % (width + 240) - 120;

      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 70, 0);
      ctx.lineTo(x + 230, height);
      ctx.lineTo(x + 90, height);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawCanopy(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;

  ctx.fillStyle = layer.color;

  for (let index = 0; index < 9; index++) {
    const x = ((index * 170 - shift) % (width + 300) + width + 300) % (width + 300) - 140;
    const y = 18 + pseudo(index, 17) * 70 - camY * layer.factor * 0.25;
    const radius = 70 + pseudo(index, 18) * 36;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.arc(x + 66, y + 24, radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = layer.accent;

  for (let index = 0; index < 14; index++) {
    const x = ((index * 123 - shift * 1.4) % (width + 200) + width + 200) % (width + 200) - 90;
    const y = 96 + pseudo(index, 19) * 70;

    ctx.beginPath();
    ctx.ellipse(x, y, 26, 12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWisps(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  for (let index = 0; index < 26; index++) {
    const baseX = pseudo(index, 20) * width;
    const baseY = height * 0.3 + pseudo(index, 21) * height * 0.55;
    const x = ((baseX - camX * layer.factor + (reducedMotion ? 0 : Math.sin(timeMs / 1600 + index) * 30)) % width + width) % width;
    const y = baseY + (reducedMotion ? 0 : Math.cos(timeMs / 1900 + index * 2) * 16);
    const radius = 2 + pseudo(index, 22) * 2.6;
    const pulse = reducedMotion ? 0.7 : 0.45 + 0.4 * Math.sin(timeMs / 500 + index * 1.7);

    ctx.fillStyle = layer.color;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawPeaks(ctx, layer, camX, camY, width, height) {
  const shift = (camX * layer.factor) % 420;
  const baseY = height - 90 - camY * layer.factor * 0.3;

  ctx.fillStyle = layer.color;

  for (let index = -1; index < Math.ceil(width / 420) + 2; index++) {
    const x = index * 420 - shift;

    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + 150, baseY - 180);
    ctx.lineTo(x + 300, baseY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = layer.accent;

  for (let index = -1; index < Math.ceil(width / 420) + 2; index++) {
    const x = index * 420 - shift;

    ctx.beginPath();
    ctx.moveTo(x + 150, baseY - 180);
    ctx.lineTo(x + 190, baseY - 120);
    ctx.lineTo(x + 150, baseY - 130);
    ctx.lineTo(x + 115, baseY - 112);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSnowHills(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const baseY = height - 60 - camY * layer.factor * 0.25;

  ctx.fillStyle = layer.color;
  ctx.beginPath();
  ctx.moveTo(0, height);

  for (let x = 0; x <= width + 30; x += 30) {
    const worldX = x + shift;
    const y = baseY + Math.sin(worldX * 0.006) * 26 + Math.sin(worldX * 0.013) * 10;
    ctx.lineTo(x, y);
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = layer.accent;

  for (let index = 0; index < 6; index++) {
    const x = ((index * 240 - shift * 1.2) % (width + 260) + width + 260) % (width + 260) - 130;
    ctx.beginPath();
    ctx.ellipse(x, baseY + 14, 70, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}


function drawIslands(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const yShift = camY * layer.factor * 0.2;
  const wrap = width + 360;

  for (let index = 0; index < 8; index++) {
    const worldX = index * 180 + pseudo(index, 110) * 80;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 180;
    const y = height * (0.18 + pseudo(index, 111) * 0.42) - yShift;
    const w = 70 + pseudo(index, 112) * 80;
    const h = 18 + pseudo(index, 113) * 22;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + h * 1.8, x + w / 2, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = layer.accent;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, w * 0.44, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArches(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const baseY = height * 0.86 - camY * layer.factor * 0.25;
  const wrap = width + 240;

  for (let index = 0; index < 5; index++) {
    const worldX = index * 260 + pseudo(index, 120) * 60;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 120;
    const archW = 62 + pseudo(index, 121) * 34;
    const archH = 70 + pseudo(index, 122) * 60;

    ctx.strokeStyle = layer.color;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x - archW / 2, baseY);
    ctx.lineTo(x - archW / 2, baseY - archH * 0.6);
    ctx.arc(x, baseY - archH * 0.6, archW / 2, Math.PI, 0);
    ctx.lineTo(x + archW / 2, baseY);
    ctx.stroke();

    ctx.strokeStyle = layer.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, baseY - archH * 0.6, archW / 2 - 4, Math.PI, 0);
    ctx.stroke();

    for (let vine = 0; vine < 3; vine++) {
      const vx = x - archW * 0.25 + vine * archW * 0.25;
      ctx.fillStyle = layer.accent;
      ctx.fillRect(vx - 2, baseY - archH * 0.6, 4, 18 + pseudo(index * 3 + vine, 123) * 24);
    }
  }
}

function drawBirds(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  const shift = camX * layer.factor;
  const wrap = width + 80;

  for (let index = 0; index < 7; index++) {
    const speed = reducedMotion ? 0 : timeMs * (0.012 + pseudo(index, 130) * 0.01);
    const x = ((pseudo(index, 131) * width + speed - shift) % wrap + wrap) % wrap - 40;
    const y = height * (0.14 + pseudo(index, 132) * 0.32) - camY * layer.factor * 0.2;
    const flap = reducedMotion ? 0.2 : Math.sin(timeMs / 220 + index * 1.7) * 0.5;
    const size = 5 + pseudo(index, 133) * 4;

    ctx.strokeStyle = layer.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - size, y + flap * size * 0.4);
    ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.45, x, y);
    ctx.quadraticCurveTo(x + size * 0.3, y - size * 0.45, x + size, y + flap * size * 0.4);
    ctx.stroke();
  }
}


function drawBanners(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  const shift = camX * layer.factor;
  const baseY = height * 0.42 - camY * layer.factor * 0.25;
  const wrap = width + 220;

  for (let index = 0; index < 7; index++) {
    const worldX = index * 210 + pseudo(index, 150) * 70;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 110;
    const bannerW = 26 + pseudo(index, 151) * 12;
    const bannerH = 56 + pseudo(index, 152) * 42;
    const wave = reducedMotion ? 0 : Math.sin(timeMs / 650 + index * 1.4) * 4;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x - bannerW / 2, baseY);
    ctx.lineTo(x + bannerW / 2, baseY);
    ctx.lineTo(x + bannerW / 2 + wave * 0.4, baseY + bannerH);
    ctx.lineTo(x + wave, baseY + bannerH + 14);
    ctx.lineTo(x - bannerW / 2 + wave * 0.4, baseY + bannerH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = layer.accent;
    ctx.fillRect(x - bannerW / 2 - 4, baseY - 4, bannerW + 8, 6);
    ctx.beginPath();
    ctx.arc(x + wave * 0.5, baseY + bannerH * 0.45, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTowers(ctx, layer, camX, camY, width, height) {
  const shift = (camX * layer.factor) % 420;
  const baseY = height - 105 - camY * layer.factor * 0.25;

  ctx.fillStyle = layer.color;
  ctx.fillRect(0, baseY, width, height - baseY);

  for (let index = -1; index < Math.ceil(width / 420) + 2; index++) {
    const x = index * 420 - shift;

    ctx.fillStyle = layer.accent || layer.color;
    ctx.fillRect(x + 40, baseY - 150, 90, 150);
    ctx.fillRect(x + 170, baseY - 110, 70, 110);

    ctx.fillStyle = layer.color;

    for (let i = 0; i < 5; i++) {
      ctx.fillRect(x + 40 + i * 20, baseY - 165, 14, 18);
    }

    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + 170 + i * 20, baseY - 122, 12, 14);
    }

    if (layer.glow) {
      ctx.fillStyle = layer.glow;
      ctx.fillRect(x + 78, baseY - 120, 12, 18);
      ctx.fillRect(x + 195, baseY - 90, 10, 14);
      ctx.fillRect(x + 110, baseY - 80, 10, 14);
    }
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.fillRect(0, baseY - 8, width, 8);
}

function drawMist(ctx, layer, camX, camY, width, height) {
  const gradient = ctx.createLinearGradient(0, height * 0.62, 0, height);

  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, layer.color);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, height * 0.62 - camY * layer.factor * 0.1, width, height * 0.38);
}

function drawAurora(
  ctx,
  layer,
  camX,
  camY,
  width,
  height,
  timeMs,
  reducedMotion
) {
  const shift = camX * layer.factor;
  const time = reducedMotion ? 0 : timeMs;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let band = 0; band < 3; band++) {
    const baseY = height * (0.14 + band * 0.08) - camY * layer.factor * 0.12;
    const amplitude = 18 + band * 6;
    const phase = reducedMotion ? band * 1.3 : time / 1800 + band * 1.3;

    ctx.strokeStyle = band % 2 === 0 ? layer.color : layer.accent;
    ctx.lineWidth = 26 - band * 5;
    ctx.lineCap = "round";
    ctx.beginPath();

    for (let x = -40; x <= width + 40; x += 32) {
      const wx = x + shift * 0.2;
      const y =
        baseY +
        Math.sin(wx * 0.006 + phase) * amplitude +
        Math.sin(wx * 0.013 - phase * 0.7) * 8;

      if (x === -40) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.stroke();
  }

  ctx.restore();
}

function drawIceSpires(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const baseY = height * 0.82 - camY * layer.factor * 0.25;
  const wrap = width + 280;

  for (let index = 0; index < 9; index++) {
    const worldX = index * 150 + pseudo(index, 90) * 70;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 140;
    const spireH = 90 + pseudo(index, 91) * 150;
    const spireW = 46 + pseudo(index, 92) * 42;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x - spireW / 2, baseY);
    ctx.lineTo(x, baseY - spireH);
    ctx.lineTo(x + spireW / 2, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = layer.accent;
    ctx.beginPath();
    ctx.moveTo(x, baseY - spireH);
    ctx.lineTo(x + spireW * 0.5, baseY);
    ctx.lineTo(x + spireW * 0.12, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCaveWalls(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const yShift = camY * layer.factor * 0.2;

  ctx.fillStyle = layer.color;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = layer.accent;
  const wrap = width + 260;

  for (let index = 0; index < 6; index++) {
    const worldX = index * 210 + pseudo(index, 70) * 90;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 130;
    const w = 100 + pseudo(index, 71) * 80;
    const mid = height * 0.5 - yShift;

    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w * 0.82, mid);
    ctx.lineTo(x + w * 0.95, height);
    ctx.lineTo(x + w * 0.05, height);
    ctx.lineTo(x + w * 0.16, mid + 30);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStalactites(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const wrap = width + 220;

  for (let index = 0; index < 14; index++) {
    const worldX = index * 110 + pseudo(index, 73) * 60;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 110;
    const len = 50 + pseudo(index, 74) * 110;

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x - 16, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x, len);
    ctx.closePath();
    ctx.fill();

    const bx = x + 55;
    const blen = 40 + pseudo(index, 75) * 80;

    ctx.fillStyle = layer.accent;
    ctx.beginPath();
    ctx.moveTo(bx - 18, height);
    ctx.lineTo(bx + 18, height);
    ctx.lineTo(bx, height - blen);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCrystalVeins(
  ctx,
  layer,
  camX,
  camY,
  width,
  height,
  timeMs,
  reducedMotion
) {
  const shift = camX * layer.factor;
  const wrap = width + 240;
  const pulse = reducedMotion ? 0.75 : 0.65 + 0.25 * Math.sin(timeMs / 900);

  for (let index = 0; index < 10; index++) {
    const worldX = index * 160 + pseudo(index, 76) * 80;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 120;
    const y =
      height * (0.28 + pseudo(index, 77) * 0.5) - camY * layer.factor * 0.1;
    const size = 16 + pseudo(index, 78) * 16;

    ctx.save();
    ctx.globalAlpha = 0.55 * pulse;
    ctx.fillStyle = layer.accent;

    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.45, y);
    ctx.lineTo(x, y + size * 0.85);
    ctx.lineTo(x - size * 0.45, y);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.4 * pulse;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.7, y);
    ctx.lineTo(x - size * 0.2, y + size * 0.3);
    ctx.lineTo(x - size * 0.85, y + size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHubForest(ctx, layer, camX, camY, width, height) {
  const shift = camX * layer.factor;
  const baseY = height * 0.84 - camY * layer.factor * 0.2;
  const wrap = width + 300;

  ctx.fillStyle = layer.color;

  for (let index = 0; index < 11; index++) {
    const worldX = index * 130 + pseudo(index, 23) * 50;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 150;
    const treeHeight = 110 + pseudo(index, 24) * 70;

    ctx.beginPath();
    ctx.moveTo(x - 38, baseY);
    ctx.lineTo(x, baseY - treeHeight);
    ctx.lineTo(x + 38, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 6, baseY - 18, 12, 20);
  }

  ctx.fillStyle = layer.accent;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, baseY);

  for (let x = 0; x <= width + 30; x += 30) {
    ctx.lineTo(x, baseY + Math.sin((x + shift) * 0.007) * 14);
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawFireflies(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  drawWisps(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
}

function drawLayer(ctx, layer, camX, camY, width, height, timeMs, reducedMotion) {
  switch (layer.kind) {
    case "hills":
      drawHills(ctx, layer, camX, camY, width, height);
      break;
    case "trees":
      drawTrees(ctx, layer, camX, camY, width, height);
      break;
    case "clouds":
      drawClouds(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    case "trunks":
      drawTrunks(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    case "canopy":
      drawCanopy(ctx, layer, camX, camY, width, height);
      break;
    case "wisps":
      drawWisps(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    case "peaks":
      drawPeaks(ctx, layer, camX, camY, width, height);
      break;
    case "snowhills":
      drawSnowHills(ctx, layer, camX, camY, width, height);
      break;
    case "aurora":
      drawAurora(
        ctx,
        layer,
        camX,
        camY,
        width,
        height,
        timeMs,
        reducedMotion
      );
      break;
    case "iceSpires":
      drawIceSpires(ctx, layer, camX, camY, width, height);
      break;
    case "islands":
      drawIslands(ctx, layer, camX, camY, width, height);
      break;
    case "arches":
      drawArches(ctx, layer, camX, camY, width, height);
      break;
    case "birds":
      drawBirds(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    case "towers":
      drawTowers(ctx, layer, camX, camY, width, height);
      break;
    case "banners":
      drawBanners(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    case "mist":
      drawMist(ctx, layer, camX, camY, width, height);
      break;
    case "caveWalls":
      drawCaveWalls(ctx, layer, camX, camY, width, height);
      break;
    case "stalactites":
      drawStalactites(ctx, layer, camX, camY, width, height);
      break;
    case "crystals":
      drawCrystalVeins(
        ctx,
        layer,
        camX,
        camY,
        width,
        height,
        timeMs,
        reducedMotion
      );
      break;
    case "hubforest":
      drawHubForest(ctx, layer, camX, camY, width, height);
      break;
    case "fireflies":
      drawFireflies(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
      break;
    default:
      break;
  }
}

function drawProps(ctx, kit, camX, camY, width, height) {
  if (kit.id !== "grass" && kit.id !== "forest" && kit.id !== "hub") {
    return;
  }

  const factor = 0.45;
  const shift = camX * factor;
  const baseY = height * 0.93 - camY * factor * 0.15;
  const wrap = width + 420;
  const t = kit.tiles;
  const dark = kit.id === "hub";

  for (let index = 0; index < 12; index++) {
    const worldX = index * 150 + pseudo(index, 60) * 90;
    const x = ((worldX - shift) % wrap + wrap) % wrap - 210;
    const kind = Math.floor(pseudo(index, 61) * 5);
    const scale = 0.8 + pseudo(index, 62) * 0.5;

    if (kind === 0) {
      // Куст
      ctx.fillStyle = dark ? "#1b2440" : t.surface;

      for (let blob = 0; blob < 3; blob++) {
        ctx.beginPath();
        ctx.arc(
          x + blob * 18 * scale - 16,
          baseY - (14 + (blob % 2) * 8) * scale,
          (17 - blob * 2) * scale,
          Math.PI,
          0
        );
        ctx.fill();
      }
    } else if (kind === 1) {
      // Камень
      ctx.fillStyle = dark ? "#2a3355" : "rgba(128, 128, 118, 0.75)";
      ctx.beginPath();
      ctx.ellipse(x, baseY - 7 * scale, 16 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 2) {
      // Пень
      ctx.fillStyle = dark ? "#1a2038" : t.dirtDark;
      ctx.fillRect(x - 11 * scale, baseY - 18 * scale, 22 * scale, 20 * scale);
      ctx.fillStyle = dark ? "#232b48" : t.dirt;
      ctx.beginPath();
      ctx.ellipse(x, baseY - 18 * scale, 12 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 3) {
      // Цветы
      for (let flower = 0; flower < 3; flower++) {
        const fx = x + (flower - 1) * 14 * scale;
        const fy = baseY - 12 * scale - (flower % 2) * 5;
        ctx.fillStyle = dark ? "#33406a" : t.surfaceEdge;
        ctx.fillRect(fx - 1, fy, 2, 14 * scale);
        ctx.fillStyle = dark ? "#ffd28a" : t.accent;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Грибы и папоротник
      ctx.fillStyle = dark ? "#242e50" : t.dirtDark;
      ctx.fillRect(x - 2, baseY - 11 * scale, 4, 12 * scale);
      ctx.fillStyle = dark ? "#3d4b78" : "#d8654f";
      ctx.beginPath();
      ctx.ellipse(x, baseY - 11 * scale, 9 * scale, 6 * scale, 0, Math.PI, 0);
      ctx.fill();
    }
  }
}

export function drawBackground(ctx, kit, camX, camY, timeMs, reducedMotion = false) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  drawSky(ctx, kit, width, height);
  drawStars(ctx, kit, width, height, timeMs, reducedMotion);
  drawSun(ctx, kit, width, height);

  for (const layer of kit.layers) {
    drawLayer(ctx, layer, camX, camY, width, height, timeMs, reducedMotion);
  }

  drawProps(ctx, kit, camX, camY, width, height);
}

function drawPollen(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 34; index++) {
    const x = ((pseudo(index, 30) * width + timeMs * 0.012 * (0.4 + pseudo(index, 31)) - camX * 0.2) % width + width) % width;
    const y = (pseudo(index, 32) * height - timeMs * 0.008 + height * 4) % height;

    ctx.fillStyle = `rgba(255, 252, 220, ${0.35 + pseudo(index, 33) * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + pseudo(index, 34) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeaves(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 26; index++) {
    const speed = 0.02 + pseudo(index, 35) * 0.03;
    const x = ((pseudo(index, 36) * width + timeMs * 0.02 - camX * 0.3) % (width + 80) + width + 80) % (width + 80) - 40;
    const y = (pseudo(index, 37) * height + timeMs * speed) % height;
    const angle = timeMs / 900 + index;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = index % 3 === 0
      ? "rgba(206, 255, 190, 0.55)"
      : "rgba(122, 180, 92, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Немного светлячков в листве.
  for (let index = 0; index < 10; index++) {
    const x = ((pseudo(index, 38) * width - camX * 0.35 + Math.sin(timeMs / 1300 + index) * 24) % width + width) % width;
    const y = height * 0.4 + pseudo(index, 39) * height * 0.5 + Math.cos(timeMs / 1700 + index) * 14;
    const alpha = 0.35 + 0.35 * Math.sin(timeMs / 600 + index * 2.1);

    ctx.fillStyle = `rgba(230, 255, 170, ${Math.max(0.1, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnow(ctx, width, height, camX, camY, timeMs) {
  for (let index = 0; index < 90; index++) {
    const factor = 0.1 + pseudo(index, 40) * 0.25;
    const wind = timeMs * (0.05 + pseudo(index, 54) * 0.06);
    const gust = Math.sin(timeMs / 900 + index * 1.7) * 22;
    const x =
      ((pseudo(index, 41) * width + wind + gust - camX * factor) % width + width) %
      width;
    const y =
      (pseudo(index, 43) * height +
        timeMs * (0.02 + pseudo(index, 44) * 0.04) -
        camY * factor) %
      height;
    const size = 1 + pseudo(index, 45) * 2.4;

    ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + pseudo(index, 55) * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, (y + height) % height, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEmbers(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 30; index++) {
    const x = ((pseudo(index, 46) * width - camX * 0.3 + Math.sin(timeMs / 1200 + index) * 20) % width + width) % width;
    const y = (height - ((pseudo(index, 47) * height + timeMs * (0.02 + pseudo(index, 48) * 0.03)) % height));
    const alpha = 0.35 + 0.4 * Math.sin(timeMs / 500 + index * 1.3);

    ctx.fillStyle = `rgba(255, 170, 80, ${Math.max(0.1, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + pseudo(index, 49) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFirefliesWeather(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 34; index++) {
    const x = ((pseudo(index, 50) * width - camX * 0.3 + Math.sin(timeMs / 1500 + index) * 26) % width + width) % width;
    const y = height * 0.35 + pseudo(index, 51) * height * 0.55 + Math.cos(timeMs / 1800 + index * 2) * 16;
    const alpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(timeMs / 650 + index * 1.7));

    ctx.fillStyle = `rgba(255, 232, 150, ${Math.max(0.08, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + pseudo(index, 52) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpores(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 34; index++) {
    const x =
      ((pseudo(index, 80) * width -
        camX * 0.25 +
        Math.sin(timeMs / 1700 + index) * 22) %
        width +
        width) %
      width;
    const y =
      (height - ((pseudo(index, 81) * height + timeMs * (0.008 + pseudo(index, 82) * 0.012)) % height));
    const alpha = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(timeMs / 800 + index * 1.4));

    ctx.fillStyle = `rgba(130, 235, 255, ${Math.max(0.08, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + pseudo(index, 83) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}


function drawPetals(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 26; index++) {
    const speed = 0.025 + pseudo(index, 140) * 0.035;
    const x = ((pseudo(index, 141) * width + timeMs * speed - camX * 0.3) % (width + 60) + width + 60) % (width + 60) - 30;
    const y = (pseudo(index, 142) * height + timeMs * (0.018 + pseudo(index, 143) * 0.02)) % height;
    const sway = Math.sin(timeMs / 900 + index * 1.4) * 14;
    const angle = timeMs / 1400 + index;

    ctx.save();
    ctx.translate(x + sway, y);
    ctx.rotate(angle);
    ctx.fillStyle = index % 3 === 0
      ? "rgba(255, 240, 200, 0.75)"
      : index % 3 === 1
        ? "rgba(255, 190, 170, 0.68)"
        : "rgba(255, 220, 140, 0.65)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}


function drawSparks(ctx, width, height, camX, timeMs) {
  for (let index = 0; index < 28; index++) {
    const x = ((pseudo(index, 160) * width + timeMs * (0.018 + pseudo(index, 161) * 0.02) - camX * 0.3) % width + width) % width;
    const y = (height - ((pseudo(index, 162) * height + timeMs * (0.02 + pseudo(index, 163) * 0.025)) % height));
    const flicker = 0.45 + 0.45 * Math.sin(timeMs / 260 + index * 2.3);

    ctx.fillStyle = `rgba(255, 170, 90, ${Math.max(0.15, flicker)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + pseudo(index, 164) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let index = 0; index < 14; index++) {
    const x = ((pseudo(index, 165) * width - camX * 0.25 + Math.sin(timeMs / 1400 + index) * 18) % width + width) % width;
    const y = (pseudo(index, 166) * height + timeMs * (0.008 + pseudo(index, 167) * 0.01)) % height;

    ctx.fillStyle = "rgba(210, 200, 220, 0.22)";
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + pseudo(index, 168) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, width, height, camX, timeMs) {
  ctx.save();
  ctx.strokeStyle = "rgba(170, 195, 255, 0.42)";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";

  for (let index = 0; index < 64; index++) {
    const speed = 0.7 + pseudo(index, 170) * 0.8;
    const x =
      ((pseudo(index, 171) * width -
        camX * 0.25 +
        timeMs * 0.08 * speed) %
        (width + 80) +
        width + 80) %
        (width + 80) -
      40;
    const y =
      ((pseudo(index, 172) * height + timeMs * 0.95 * speed) % (height + 40)) -
      20;
    const len = 12 + pseudo(index, 173) * 12;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.35, y + len);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawWeather(ctx, kit, camX, camY, timeMs, reducedMotion = false) {
  if (reducedMotion || kit.particles === "none") {
    return;
  }

  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  switch (kit.particles) {
    case "pollen":
      drawPollen(ctx, width, height, camX, timeMs);
      break;
    case "leaves":
      drawLeaves(ctx, width, height, camX, timeMs);
      break;
    case "spores":
      drawSpores(ctx, width, height, camX, timeMs);
      break;
    case "snow":
      drawSnow(ctx, width, height, camX, camY, timeMs);
      break;
    case "petals":
      drawPetals(ctx, width, height, camX, timeMs);
      break;
    case "embers":
      drawEmbers(ctx, width, height, camX, timeMs);
      break;
    case "sparks":
      drawSparks(ctx, width, height, camX, timeMs);
      break;
    case "fireflies":
      drawFirefliesWeather(ctx, width, height, camX, timeMs);
      break;
    case "rain":
      drawRain(ctx, width, height, camX, timeMs);
      break;
    default:
      break;
  }
}
