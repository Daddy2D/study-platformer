import { TILE, SETTINGS } from "../core/settings.js";
import { canvas, ctx } from "../core/canvas.js";
import { IMAGES } from "../core/sprites.js";
import { state } from "../core/state.js";
import { clamp } from "./collision.js";
import { player } from "./player.js";
import { getBossOutlineColor } from "./boss-phase.js";
import { getBubbleCount } from "./oxygen.js";
import {
  drawEffectOverlay,
  drawParticles,
  drawScreenFlash,
  drawUiEffects
} from "../core/effects.js";
import { getUiPalette, uiFont, withAlpha } from "../core/ui-palette.js";
import {
  formatTimeFrames,
  getStarsText,
  getProgressOverview,
  getAchievementList
} from "./progress.js";
import { getBiomeKit } from "./render/biomes.js";
import { drawBackground, drawWeather } from "./render/background.js";
import {
  collectSolidCells,
  drawSolidDecor,
  drawSolidTile,
  getTileEdgeMask,
  getTileVariant
} from "./render/tiles.js";
import { collectLights, drawLighting } from "./render/lighting.js";
import { drawWater } from "./render/water.js";
import { drawHub } from "./render/hub.js";
import { drawDialogue } from "./render/dialogue.js";
import { drawShop } from "./render/shop.js";
import { isDialogueOpen } from "./dialogue.js";
import { findNearbySwitch, findNearbyTorch } from "./mechanics.js";
import { findNearbyAnchor } from "./hook.js";
import { getShopView } from "./big-world.js";
import { getActiveSkinCanvas } from "./skin-render.js";
import { getLightningBrightness } from "./lightning.js";
import { ABILITIES, ABILITY_IDS } from "../data/abilities.js";

// ============================================
// ОТРИСОВКА
// ============================================

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function drawSprite(name, fallbackColor, x, y, w, h) {
  const img = IMAGES[name];

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(x, y, w, h);
  }
}

function drawSpike(spike) {
  const img = IMAGES.spike;

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, spike.x, spike.y, spike.w, spike.h);
  } else {
    ctx.fillStyle = "#c0392b";

    ctx.beginPath();
    ctx.moveTo(spike.x + 4, spike.y + spike.h - 4);
    ctx.lineTo(spike.x + spike.w / 2, spike.y + 6);
    ctx.lineTo(spike.x + spike.w - 4, spike.y + spike.h - 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCheckpoint(checkpoint) {
  const img = IMAGES.checkpoint;

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(
      img,
      checkpoint.x,
      checkpoint.y,
      checkpoint.w,
      checkpoint.h
    );

    if (checkpoint.active) {
      ctx.strokeStyle = "#2ecc71";
      ctx.lineWidth = 3;
      ctx.strokeRect(
        checkpoint.x + 2,
        checkpoint.y + 2,
        checkpoint.w - 4,
        checkpoint.h - 4
      );
    }
  } else {
    ctx.fillStyle = "#7f8c8d";
    ctx.fillRect(checkpoint.x + 20, checkpoint.y + 6, 6, checkpoint.h - 12);

    ctx.fillStyle = checkpoint.active ? "#2ecc71" : "#bdc3c7";
    ctx.fillRect(checkpoint.x + 26, checkpoint.y + 10, 16, 12);
  }
}

function drawSpring(spring) {
  const squash = spring.timer > 0 ? 0.62 : 1;
  const height = spring.h * squash;
  const y = spring.y + spring.h - height;

  drawSprite("spring", "#e74c3c", spring.x, y, spring.w, height);
}

function drawFallingPlatform(platform) {
  if (platform.state === "gone") {
    return;
  }

  const reducedMotion = prefersReducedMotion();
  const shake =
    platform.state === "shaking" && !reducedMotion
      ? Math.sin(Date.now() / 22) * 3
      : 0;

  ctx.save();
  ctx.globalAlpha = platform.state === "falling" ? 0.7 : 1;

  drawSprite(
    platform.fragile ? "fragile" : "falling",
    platform.fragile ? "#d9b078" : "#c08a4a",
    platform.x + shake,
    platform.y,
    platform.w,
    platform.h
  );

  if (platform.state === "shaking") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      platform.x + shake + 2,
      platform.y + 2,
      platform.w - 4,
      platform.h - 4
    );
  }

  ctx.restore();
}

function drawOneWayPlatform(platform) {
  drawSprite(
    "oneway",
    "#d9a441",
    platform.x,
    platform.y,
    platform.w,
    platform.h
  );
}

function drawBreakable(block) {
  if (block.broken) {
    return;
  }

  drawSprite("breakable", "#b8793f", block.x, block.y, block.w, block.h);
}

function drawLadder(ladder) {
  drawSprite("ladder", "#a06a3b", ladder.x, ladder.y, ladder.w, ladder.h);
}

function drawSaw(saw) {
  const centerX = saw.x + saw.w / 2;
  const centerY = saw.y + saw.h / 2;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(saw.angle);
  drawSprite("saw", "#95a5a6", -saw.w / 2, -saw.h / 2, saw.w, saw.h);
  ctx.restore();
}

function drawCannon(cannon) {
  ctx.save();

  if (cannon.dir < 0) {
    ctx.translate(cannon.x + cannon.w, cannon.y);
    ctx.scale(-1, 1);
    drawSprite("cannon", "#6b7280", 0, 0, cannon.w, cannon.h);
  } else {
    drawSprite(
      "cannon",
      "#6b7280",
      cannon.x,
      cannon.y,
      cannon.w,
      cannon.h
    );
  }

  ctx.restore();
}

function drawBoss() {
  if (!state.boss || state.boss.dead) {
    return;
  }

  const flash =
    state.boss.hurtTimer > 0 &&
    Math.floor(state.boss.hurtTimer / 5) % 2 === 0;

  ctx.save();

  if (flash) {
    ctx.globalAlpha = 0.45;
  }

  drawSprite(state.boss.spriteName, state.boss.color, state.boss.x, state.boss.y, state.boss.w, state.boss.h);

  ctx.globalAlpha = 1;

  const outline = getBossOutlineColor(state.boss);

  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = state.boss.phase >= 3 ? 5 : 4;
    ctx.strokeRect(state.boss.x - 3, state.boss.y - 3, state.boss.w + 6, state.boss.h + 6);
  }

  // Слабая точка на макушке и телеграф выстрела.
  const reduced = prefersReducedMotion();
  const bossCx = state.boss.x + state.boss.w / 2;
  const bossCy = state.boss.y + state.boss.h / 2;
  const weakY = state.boss.y + state.boss.h * 0.16;
  const weakPulse = reduced ? 1 : 1 + 0.18 * Math.sin(Date.now() / 180);

  ctx.save();
  ctx.fillStyle = "rgba(255, 244, 190, 0.9)";
  ctx.strokeStyle = "rgba(90, 40, 20, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bossCx, weakY, 6.5 * weakPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (state.boss.shootTimer > 0 && state.boss.shootTimer <= 20) {
    const charge = 1 - state.boss.shootTimer / 20;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 200, 120, ${0.35 + charge * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bossCx, bossCy, state.boss.w * (0.55 + charge * 0.25), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.boss.phase >= 2) {
    const hue =
      state.boss.type === "snow"
        ? "150, 220, 255"
        : state.boss.type === "storm"
          ? "150, 130, 255"
          : state.boss.type === "sky"
            ? "255, 220, 130"
            : state.boss.type === "caves"
              ? "90, 220, 240"
              : "255, 150, 90";
    ctx.save();
    ctx.fillStyle = `rgba(${hue}, 0.16)`;
    ctx.beginPath();
    ctx.ellipse(bossCx, state.boss.y + state.boss.h + 2, state.boss.w * 0.7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Глаза смотрят в сторону игрока
  const eyeY = state.boss.y + state.boss.h * 0.3;
  const eyeX = state.boss.x + state.boss.w * 0.5;

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(eyeX - 15, eyeY, 7, 0, Math.PI * 2);
  ctx.arc(eyeX + 15, eyeY, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1f2937";
  ctx.beginPath();
  ctx.arc(eyeX - 15 + state.boss.dir * 2, eyeY, 3.5, 0, Math.PI * 2);
  ctx.arc(eyeX + 15 + state.boss.dir * 2, eyeY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawKey(key) {
  const img = IMAGES.key;

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, key.x, key.y, key.w, key.h);
  } else {
    ctx.fillStyle = "#f1c40f";

    ctx.fillRect(key.x, key.y + key.h * 0.35, key.w, key.h * 0.3);
    ctx.fillRect(key.x + key.w * 0.45, key.y, key.w * 0.15, key.h);
  }
}

function drawDoor(door) {
  if (door.open) {
    ctx.globalAlpha = 0.3;
  }

  drawSprite("door", "#8b5a2b", door.x, door.y, door.w, door.h);

  ctx.globalAlpha = 1;

  if (!door.open) {
    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(
      door.x + door.w / 2 - 3,
      door.y + door.h / 2 - 4,
      6,
      12
    );
  }
}

function drawBullet(bullet) {
  const img = IMAGES.bullet;

  if (!bullet.boss && img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, bullet.x, bullet.y, bullet.w, bullet.h);
  } else {
    ctx.fillStyle = bullet.boss
      ? bullet.bossType === "snow"
        ? "#7fd8ff"
        : bullet.bossType === "storm"
          ? "#b8a7ff"
          : bullet.bossType === "sky"
          ? "#ffd27f"
          : bullet.bossType === "king"
            ? "#e06a45"
            : bullet.bossType === "castle"
          ? "#ffa64d"
          : bullet.bossType === "caves"
            ? "#5fe6ff"
            : "#b54bff"
      : "#e74c3c";

    ctx.beginPath();
    ctx.arc(
      bullet.x + bullet.w / 2,
      bullet.y + bullet.h / 2,
      bullet.w / 2,
      0,
      Math.PI * 2
    );

    ctx.fill();

    if (bullet.boss) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawEnemy(enemy) {
  if (enemy.dead) {
    return;
  }

  const reducedMotion = prefersReducedMotion();

  if (enemy.flying) {
    const bob = reducedMotion ? 0 : Math.sin(Date.now() / 240 + enemy.x) * 4;
    drawSprite("moth", "#f2b64a", enemy.x, enemy.y + bob, enemy.w, enemy.h);
    return;
  }

  if (enemy.jumper) {
    const stretch = enemy.onGround ? 1 : 0.92;
    const w = enemy.w * (enemy.onGround ? 1 : 1.02);
    const h = enemy.h * stretch;
    drawSprite(
      "jumper",
      "#5fd0c0",
      enemy.x,
      enemy.y + (enemy.h - h),
      w,
      h
    );
    return;
  }

  const forest = state.currentBiome === "forest";

  drawSprite(
    enemy.shooter ? "shooter" : forest ? "enemyForest" : "enemy",
    enemy.shooter ? "#e67e22" : forest ? "#5a9d4f" : "#d94f4f",
    enemy.x,
    enemy.y,
    enemy.w,
    enemy.h
  );

  if (enemy.shooter) {
    ctx.fillStyle = "#333";

    if (enemy.dir > 0) {
      ctx.fillRect(
        enemy.x + enemy.w - 6,
        enemy.y + enemy.h / 2 - 3,
        14,
        6
      );
    } else {
      ctx.fillRect(
        enemy.x - 8,
        enemy.y + enemy.h / 2 - 3,
        14,
        6
      );
    }

    // Телеграф выстрела: тёплый огонёк у ствола перед выстрелом.
    if (
      enemy.shootCooldown !== undefined &&
      enemy.shootCooldown > 0 &&
      enemy.shootCooldown < 18
    ) {
      const alpha = reducedMotion
        ? 0.55
        : 0.45 + 0.35 * Math.sin(Date.now() / 60);
      const glowX = enemy.dir > 0 ? enemy.x + enemy.w + 8 : enemy.x - 12;

      ctx.fillStyle = `rgba(255, 196, 96, ${Math.max(0.15, alpha)})`;
      ctx.beginPath();
      ctx.arc(glowX, enemy.y + enemy.h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawExit(exit) {
  const flagHeight = TILE * 2;

  drawSprite(
    "exit",
    "#27ae60",
    exit.x,
    exit.y + exit.h - flagHeight,
    exit.w,
    flagHeight
  );

  // На уровне с боссом финиш закрыт до победы
  if (state.boss && !state.bossDefeated) {
    ctx.fillStyle = "rgba(20, 20, 35, 0.55)";
    ctx.fillRect(exit.x - 6, exit.y + exit.h - flagHeight, exit.w + 12, flagHeight);

    ctx.fillStyle = "#f1c40f";
    ctx.fillRect(exit.x + exit.w / 2 - 10, exit.y + exit.h - 30, 20, 16);

    ctx.strokeStyle = "#f1c40f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(exit.x + exit.w / 2, exit.y + exit.h - 30, 8, Math.PI, 0);
    ctx.stroke();
  }
}

// ============================================
// МЕНЮ, КНОПКИ И ПОДСКАЗКИ
// ============================================

function drawCenteredText(text, x, y, font, color, maxWidth) {
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.fillStyle = color;

  if (maxWidth) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }
}

function drawHeart(x, y, size, filled) {
  const C = getUiPalette();
  const w = size;
  const h = size;
  const cx = x + w / 2;

  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.3);
  ctx.bezierCurveTo(cx, y, x, y, x, y + h * 0.35);
  ctx.bezierCurveTo(x, y + h * 0.62, cx, y + h * 0.82, cx, y + h);
  ctx.bezierCurveTo(cx, y + h * 0.82, x + w, y + h * 0.62, x + w, y + h * 0.35);
  ctx.bezierCurveTo(x + w, y, cx, y, cx, y + h * 0.3);
  ctx.closePath();

  ctx.fillStyle = filled ? C.danger : withAlpha(C.surface, 0.9);
  ctx.fill();

  ctx.strokeStyle = filled ? C.danger : C.border;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawUiButtons() {
  const C = getUiPalette();

  for (let i = 0; i < state.uiButtons.length; i++) {
    const button = state.uiButtons[i];
    const rect = button.rect;
    const selected = i === state.uiIndex;

    ctx.fillStyle = selected ? C.surfaceWarm : withAlpha(C.surface, 0.96);

    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Нижняя грань: кнопка выглядит объёмной и проседает при нажатии
    ctx.fillStyle = selected ? C.accent : C.border;
    ctx.fillRect(rect.x + 2, rect.y + rect.h - 5, rect.w - 4, 3);

    ctx.strokeStyle = selected ? C.accent : C.border;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);

    const cx = rect.x + rect.w / 2;

    ctx.textAlign = "center";
    ctx.fillStyle = C.fg;

    if (button.sub) {
      ctx.font = uiFont(20, "800");
      ctx.fillText(button.label, cx, rect.y + rect.h / 2 - 2, rect.w - 24);

      ctx.font = uiFont(13, "600");
      ctx.fillStyle = selected ? C.fg2 : C.muted;
      ctx.fillText(button.sub, cx, rect.y + rect.h / 2 + 16, rect.w - 24);
    } else {
      ctx.font = uiFont(21, "800");
      ctx.fillText(button.label, cx, rect.y + rect.h / 2 + 7, rect.w - 24);
    }
  }
}

function drawMenuBackground() {
  const C = getUiPalette();

  drawBackground(ctx, getBiomeKit("grass"), 0, 0, Date.now(), prefersReducedMotion());

  // Полоска земли внизу, чтобы меню было похоже на игру
  const groundY = canvas.height - TILE;

  for (let x = 0; x < canvas.width; x += TILE) {
    drawSprite("ground", "#7a4f2a", x, groundY, TILE, TILE);
  }

  ctx.fillStyle = withAlpha(C.bg, 0.9);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawStatsScreen() {
  const C = getUiPalette();

  drawMenuBackground();

  const overview = getProgressOverview();
  const achievements = getAchievementList();

  ctx.save();
  ctx.fillStyle = withAlpha(C.bg, 0.86);
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawCenteredText(
    state.uiTitle,
    canvas.width / 2,
    78,
    uiFont(44, "800", "display"),
    C.fg
  );

  drawCenteredText(
    state.uiSubtitle,
    canvas.width / 2,
    112,
    uiFont(18, "600"),
    C.fg2
  );

  // Общая статистика
  ctx.fillStyle = withAlpha(C.surface, 0.94);
  ctx.fillRect(80, 135, 800, 92);

  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(80, 135, 800, 92);

  ctx.textAlign = "left";
  ctx.font = uiFont(18, "800");
  ctx.fillStyle = C.fg;

  ctx.fillText(
    `Пройдено уровней: ${overview.completed}/${overview.totalLevels}`,
    100,
    166
  );
  ctx.fillText(
    `Звёзды: ${overview.stars}/${overview.maxStars}`,
    100,
    196
  );
  ctx.fillText(
    `Монеты: ${overview.coins}/${overview.coinsPossible}`,
    100,
    224
  );

  ctx.fillText(`Потеряно жизней: ${overview.deaths}`, 500, 166);
  ctx.fillText(`Попыток: ${overview.attempts}`, 500, 196);
  ctx.fillText(`Побед: ${overview.completions}`, 500, 224);

  // Достижения
  ctx.fillStyle = withAlpha(C.surface, 0.94);
  ctx.fillRect(80, 245, 800, 205);

  ctx.strokeStyle = C.border;
  ctx.strokeRect(80, 245, 800, 205);

  for (let index = 0; index < achievements.length; index++) {
    const achievement = achievements[index];
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = 100 + column * 400;
    const y = 274 + row * 46;

    ctx.textAlign = "left";
    ctx.font = uiFont(16, "800");
    ctx.fillStyle = achievement.unlocked ? C.success : C.muted;

    ctx.fillText(
      `${achievement.unlocked ? "✓" : "•"} ${achievement.title}`,
      x,
      y
    );

    ctx.font = uiFont(12, "600");
    ctx.fillStyle = achievement.unlocked ? C.fg2 : C.muted;

    ctx.fillText(achievement.description, x + 18, y + 17);
  }

  ctx.restore();

  drawUiButtons();

  drawCenteredText(
    state.uiHint,
    canvas.width / 2,
    530,
    uiFont(14, "600"),
    C.fg2
  );
}

function drawMenuScreen() {
  const C = getUiPalette();

  drawMenuBackground();

  const firstButtonY = state.uiButtons.length > 0 ? state.uiButtons[0].rect.y : 190;

  // Заголовок с мягким светлым контуром, как наклейка
  ctx.textAlign = "center";
  ctx.font = uiFont(52, "800", "display");
  ctx.lineWidth = 10;
  ctx.strokeStyle = withAlpha(C.bg, 0.92);
  ctx.strokeText(state.uiTitle, canvas.width / 2, 90);

  ctx.fillStyle = C.fg;
  ctx.fillText(state.uiTitle, canvas.width / 2, 90);

  drawCenteredText(
    state.uiSubtitle,
    canvas.width / 2,
    130,
    uiFont(20, "600"),
    C.fg2,
    canvas.width - 80
  );

  if (state.uiMessage) {
    drawCenteredText(
      state.uiMessage,
      canvas.width / 2,
      firstButtonY - 16,
      uiFont(16, "600"),
      C.fg,
      canvas.width - 80
    );
  }

  drawUiButtons();
  drawSelectedLevelInfo();

  drawCenteredText(
    state.uiHint,
    canvas.width / 2,
    state.gameState === "custom" ? canvas.height - 12 : canvas.height - 26,
    uiFont(16, "600"),
    C.fg2,
    canvas.width - 60
  );
}

// Карта кампании: восемь точек, путь и панель выбранного уровня.
function drawLevelMapScreen() {
  const C = getUiPalette();

  drawMenuBackground();

  drawCenteredText(
    state.uiTitle,
    canvas.width / 2,
    74,
    uiFont(38, "800", "display"),
    C.fg
  );

  drawCenteredText(
    state.uiSubtitle,
    canvas.width / 2,
    108,
    uiFont(17, "600"),
    C.fg2,
    canvas.width - 80
  );

  const levels = state.uiButtons.filter(
    button =>
      button.action === "startLevel" || button.action === "startWorldLevel"
  );

  // Путь рисуем до точек, чтобы линия уходила под кружки.
  ctx.save();
  ctx.lineWidth = 8;
  ctx.lineCap = "round";

  for (let index = 0; index < levels.length - 1; index++) {
    const current = levels[index];
    const next = levels[index + 1];

    ctx.strokeStyle = next.completed
      ? C.success
      : next.unlocked
        ? withAlpha(C.accent, 0.55)
        : C.borderSoft;

    ctx.beginPath();
    ctx.moveTo(current.nodeX, current.nodeY);
    ctx.lineTo(next.nodeX, next.nodeY);
    ctx.stroke();
  }

  ctx.restore();

  for (let index = 0; index < levels.length; index++) {
    drawMapNode(levels[index], index, state.uiIndex === index);
  }

  const selected = state.uiButtons[state.uiIndex];

  if (
    selected &&
    (selected.action === "startLevel" || selected.action === "startWorldLevel")
  ) {
    const panelX = 70;
    const panelY = 400;
    const panelW = 700;
    const panelH = 78;

    ctx.fillStyle = withAlpha(C.surface, 0.94);
    ctx.fillRect(panelX, panelY, panelW, panelH);

    ctx.strokeStyle = C.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.textAlign = "left";
    ctx.fillStyle = C.fg;
    ctx.font = uiFont(20, "800");
    ctx.fillText(
      `${selected.levelIndex + 1}. ${selected.label}`,
      panelX + 20,
      panelY + 30,
      panelW - 40
    );

    let details;

    if (state.worldMapWorldId) {
      if (selected.locked) {
        details =
          selected.kind === "secret"
            ? "Нужна реликвия мира — найди её в тайнике."
            : "Сначала пройди предыдущий уровень.";
      } else if (selected.completed) {
        const starLine =
          "★".repeat(selected.stars) + "☆".repeat(3 - selected.stars);

        details = `Звёзды: ${starLine}${selected.note ? ` · ${selected.note}` : ""}`;
      } else {
        details = selected.note || "Уровень готов к прохождению.";
      }
    } else if (selected.locked) {
      details = `Сначала пройди уровень ${selected.levelIndex}.`;
    } else if (selected.completed) {
      const best =
        selected.bestTimeFrames !== null
          ? formatTimeFrames(selected.bestTimeFrames)
          : "—";

      details = `Лучшее: ${best} · жизни: ${selected.bestLives}${
        selected.note ? ` · ${selected.note}` : ""
      }`;
    } else {
      details = selected.note || "Уровень готов к прохождению.";
    }

    ctx.fillStyle = C.fg2;
    ctx.font = uiFont(14, "600");
    ctx.fillText(details, panelX + 20, panelY + 56, panelW - 40);
  }

  const back = state.uiButtons.find(button => button.action === "back");

  if (back) {
    const selectedBack = state.uiButtons[state.uiIndex] === back;

    ctx.fillStyle = selectedBack ? C.surfaceWarm : C.surface;
    ctx.fillRect(back.rect.x, back.rect.y, back.rect.w, back.rect.h);

    ctx.fillStyle = selectedBack ? C.accent : C.border;
    ctx.fillRect(
      back.rect.x + 2,
      back.rect.y + back.rect.h - 5,
      back.rect.w - 4,
      3
    );

    ctx.strokeStyle = selectedBack ? C.accent : C.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      back.rect.x + 1,
      back.rect.y + 1,
      back.rect.w - 2,
      back.rect.h - 2
    );

    ctx.fillStyle = C.fg;
    ctx.font = uiFont(15, "800");
    ctx.textAlign = "center";
    ctx.fillText(
      back.label,
      back.rect.x + back.rect.w / 2,
      back.rect.y + back.rect.h / 2 + 6
    );
  }

  drawCenteredText(
    state.uiHint,
    canvas.width / 2,
    522,
    uiFont(14, "600"),
    C.fg2,
    canvas.width - 60
  );
}

function drawMapNode(button, index, selected) {
  const C = getUiPalette();
  const cx = button.nodeX;
  const cy = button.nodeY;
  const radius = 30;

  if (selected) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);

  ctx.fillStyle = button.completed
    ? C.surfaceWarm
    : button.unlocked
      ? C.surface
      : withAlpha(C.surface, 0.55);
  ctx.fill();

  ctx.strokeStyle = button.completed
    ? C.success
    : button.unlocked
      ? C.accent
      : C.borderSoft;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = button.unlocked ? C.fg : C.muted;
  ctx.font = uiFont(22, "800", "display");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(index + 1), cx, button.completed ? cy - 4 : cy + 1);
  ctx.textBaseline = "alphabetic";

  if (button.completed) {
    ctx.fillStyle = C.accent;
    ctx.font = uiFont(11, "700");
    ctx.fillText(getStarsText(button.stars), cx, cy + 20);
  }

  if (button.locked) {
    ctx.strokeStyle = C.muted;
    ctx.fillStyle = C.muted;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(cx + 19, cy - 23, 5, Math.PI, 0);
    ctx.stroke();

    ctx.fillRect(cx + 14, cy - 22, 10, 9);
  }
}

// Автор и строка «чем интересен» для выбранного уровня.
// Показываем только на экране своих уровней: у кампании своя карта.
function drawSelectedLevelInfo() {
  const C = getUiPalette();

  if (state.gameState !== "custom") {
    return;
  }

  const button = state.uiButtons[state.uiIndex];

  if (!button) {
    return;
  }

  const author = button.author ? `Автор: ${button.author}` : "";
  const note = button.note || "";

  if (!author && !note) {
    return;
  }

  // Строку ставим под последней кнопкой, чтобы не наехать на неё
  const lastBottom = state.uiButtons.reduce(
    (max, item) => Math.max(max, item.rect.y + item.rect.h),
    0
  );

  const y = Math.min(canvas.height - 60, lastBottom + 16);

  if (author) {
    drawCenteredText(
      author,
      canvas.width / 2,
      y,
      uiFont(16, "800"),
      C.fg,
      canvas.width - 80
    );
  }

  if (note) {
    drawCenteredText(
      note,
      canvas.width / 2,
      y + 24,
      uiFont(15, "600"),
      C.fg2,
      canvas.width - 80
    );
  }
}

// ============================================
// HUD И ОВЕРЛЕИ
// ============================================

function drawBossHud() {
  const C = getUiPalette();

  if (!state.boss || state.bossDefeated) {
    return;
  }

  const width = 360;
  const x = canvas.width - width - 14;
  const y = 14;
  const height = 68;

  ctx.fillStyle = C.surface;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  ctx.textAlign = "left";
  ctx.fillStyle = C.danger;
  ctx.font = uiFont(17, "800");
  ctx.fillText(state.boss.title, x + 14, y + 25);

  ctx.textAlign = "right";
  ctx.fillStyle = C.fg2;
  ctx.font = uiFont(14, "600");
  ctx.fillText(
    `Фаза ${state.boss.phase} из ${state.boss.maxPhase || 2}`,
    x + width - 14,
    y + 25
  );

  const barX = x + 14;
  const barY = y + 36;
  const barWidth = width - 28;
  const gap = 6;
  const segmentWidth = (barWidth - gap * (state.boss.maxHp - 1)) / state.boss.maxHp;

  for (let i = 0; i < state.boss.maxHp; i++) {
    const filled = i < state.boss.hp;

    ctx.fillStyle = filled ? C.danger : withAlpha(C.surfaceWarm, 0.9);
    ctx.fillRect(barX + i * (segmentWidth + gap), barY, segmentWidth, 16);

    ctx.strokeStyle = filled ? withAlpha(C.danger, 0.55) : C.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      barX + i * (segmentWidth + gap),
      barY,
      segmentWidth,
      16
    );
  }

  if (!state.boss.active) {
    ctx.textAlign = "center";
    ctx.fillStyle = C.muted;
    ctx.font = uiFont(14, "600");
    ctx.fillText("Босс ждёт игрока", x + width / 2, y + height - 6);
  }
}

function drawBossMessage() {
  const C = getUiPalette();

  if (state.bossMessageTimer <= 0 || !state.boss || !state.bossMessageText) {
    return;
  }

  const padding = 22;

  ctx.save();
  ctx.font = uiFont(24, "800");

  const textWidth = Math.min(
    canvas.width - 80,
    ctx.measureText(state.bossMessageText).width + padding * 2
  );

  const x = canvas.width / 2 - textWidth / 2;

  ctx.fillStyle = state.bossDefeated ? C.success : C.danger;

  ctx.fillRect(x, 100, textWidth, 46);

  ctx.strokeStyle = withAlpha(C.accentOn, 0.55);
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, 101, textWidth - 2, 44);

  drawCenteredText(
    state.bossMessageText,
    canvas.width / 2,
    132,
    uiFont(24, "800"),
    C.accentOn,
    canvas.width - 100
  );

  ctx.restore();
}

function drawStarIcon(x, y, size) {
  const C = getUiPalette();
  const cx = x + size / 2;
  const cy = y + size / 2;
  const outer = size / 2;
  const inner = outer * 0.45;

  ctx.beginPath();

  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;

    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.closePath();
  ctx.fillStyle = C.accent;
  ctx.fill();
}

function drawClockIcon(x, y, size) {
  const C = getUiPalette();
  const cx = x + size / 2;
  const cy = y + size / 2;

  ctx.strokeStyle = C.fg2;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - size * 0.28);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + size * 0.22, cy + size * 0.1);
  ctx.stroke();
}


function drawOxygenBubbles(ctx, C, oxygen, max) {
  const total = 10;
  const filled = getBubbleCount(oxygen, max, total);
  const spacing = 17;
  const width = total * spacing + 12;
  const x = 20;
  const y = 86;
  const height = 28;
  const reducedMotion = prefersReducedMotion();
  const now = Date.now();

  ctx.save();
  ctx.fillStyle = withAlpha(C.surface, 0.92);
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);

  for (let index = 0; index < total; index++) {
    const cx = x + 13 + index * spacing;
    const bob = reducedMotion ? 0 : Math.sin(now / 320 + index * 1.3) * 1.4;
    const cy = y + height / 2 + bob;
    const radius = 5.6;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);

    if (index < filled) {
      ctx.fillStyle = filled <= 2 ? "#ff9f68" : "#7fe3ff";
      ctx.fill();
      ctx.strokeStyle = "#123044";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(cx - 1.8, cy - 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = withAlpha(C.surfaceWarm || C.surface, 0.55);
      ctx.fill();
      ctx.strokeStyle = C.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud() {
  const C = getUiPalette();

  ctx.save();

  ctx.fillStyle = withAlpha(C.surface, 0.92);
  ctx.fillRect(10, 10, 430, 68);

  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 430, 68);

  ctx.fillStyle = C.fg;
  ctx.font = uiFont(13, "800");
  ctx.textAlign = "left";

  const levelLabel =
    state.levelSource === "builtin"
      ? `Уровень: ${state.currentLevelIndex + 1}/${state.gameLevels.length}`
      : state.levelSource === "test"
        ? "Проверка уровня"
        : state.levelSource === "bigworld"
          ? "Большой мир"
          : state.levelSource === "random"
            ? "Случайный лабиринт"
            : "Свой уровень";

  ctx.fillText(levelLabel, 20, 28, 300);

  ctx.font = uiFont(11, "600");
  ctx.fillStyle = C.fg2;
  ctx.fillText(state.currentLevelName, 20, 44, 300);

  const heartTotal = state.maxLives || SETTINGS.startLives;

  for (let i = 0; i < heartTotal; i++) {
    drawHeart(330 + i * 20, 14, 16, i < state.lives);
  }

  ctx.fillStyle = C.fg;
  ctx.font = uiFont(13, "700");
  drawStarIcon(20, 46, 14);
  ctx.fillText(`Очки: ${state.score}`, 38, 60);

  drawSprite("coin", C.warn, 120, 46, 14, 14);
  ctx.fillText(`Монеты: ${state.coinsTaken}/${state.coinsTotal}`, 138, 60);

  drawSprite("key", C.success, 240, 46, 14, 14);
  ctx.fillText(`Ключи: ${state.keyCount}`, 258, 60);

  drawClockIcon(330, 46, 14);
  ctx.fillText(
    `Время: ${formatTimeFrames(state.levelTimerFrames)}`,
    348,
    60
  );

  // Подсказка по управлению только на первом уровне и только первые 10 секунд.
  if (
    state.levelSource === "builtin" &&
    state.currentLevelIndex === 0 &&
    !state.levelComplete &&
    state.levelTimerFrames < 600
  ) {
    const hintWidth = 432;
    const hintX = canvas.width - hintWidth - 10;

    ctx.fillStyle = withAlpha(C.surface, 0.9);
    ctx.fillRect(hintX, 10, hintWidth, 28);

    ctx.strokeStyle = C.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(hintX, 10, hintWidth, 28);

    ctx.fillStyle = C.fg;
    ctx.font = uiFont(12, "600");
    ctx.fillText(
      "← → движение · Space прыжок · P пауза · R заново · Q меню",
      hintX + 12,
      29
    );
  }

  drawBossHud();
  drawBossMessage();

  // Иконки найденных способностей рядом с HUD.
  const ownedAbilities = ABILITY_IDS.filter(
    id => state.abilities && state.abilities[id]
  );

  ownedAbilities.forEach((id, index) => {
    const x = 446 + index * 26;

    if (id === "push") {
      drawSprite("abilityPush", "#5fc7e8", x, 16, 22, 22);
    } else {
      ctx.fillStyle = withAlpha(C.surface, 0.92);
      ctx.beginPath();
      ctx.arc(x + 11, 27, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5fc7e8";
      ctx.beginPath();
      ctx.arc(x + 11, 27, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#123044";
      ctx.font = uiFont(11, "800");
      ctx.textAlign = "center";
      ctx.fillText(ABILITIES[id]?.symbol || "", x + 11, 31);
      ctx.textAlign = "left";
    }
  });

  // Пузыри кислорода под водой.
  if (state.abilities?.swim && player.inWater) {
    drawOxygenBubbles(ctx, C, state.oxygen, SETTINGS.oxygenMax);
  }

  // Компактная подсказка, пока игрок плывёт.
  if (state.bigWorld && state.abilities?.swim && player.inWater) {
    const outOfBreath = state.oxygen <= 0;
    const low = state.oxygen <= SETTINGS.oxygenMax * 0.25;
    const hint = outOfBreath
      ? "Кислород кончился! Нажимай Space — вынырнуть"
      : low
        ? "Кислород на исходе — плыви к поверхности"
        : "↑ ↓ — плыть · Space — толчок от воды";
    ctx.save();
    ctx.font = uiFont(13, "700");
    const boxW = Math.min(
      canvas.width - 20,
      Math.ceil(ctx.measureText(hint).width) + 36
    );
    ctx.restore();
    const boxH = 26;
    const boxX = canvas.width / 2 - boxW / 2;
    const boxY = canvas.height - 44;

    ctx.fillStyle = withAlpha(C.surface, 0.92);
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.fillStyle = C.fg;
    ctx.font = uiFont(13, "700");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hint, canvas.width / 2, boxY + boxH / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  ctx.restore();
}

function drawOverlayTitle(title, subtitle, color) {
  const C = getUiPalette();
  const cx = canvas.width / 2;

  ctx.textAlign = "center";
  ctx.font = uiFont(44, "800", "display");
  ctx.lineWidth = 10;
  ctx.strokeStyle = withAlpha(C.bg, 0.92);
  ctx.strokeText(title, cx, 215);

  ctx.fillStyle = color || C.fg;
  ctx.fillText(title, cx, 215);

  if (subtitle) {
    drawCenteredText(
      subtitle,
      cx,
      252,
      uiFont(21, "600"),
      C.fg2,
      canvas.width - 80
    );
  }
}

function drawAbilityCelebration() {
  const C = getUiPalette();
  const celebration = state.abilityCelebration;
  const info = ABILITIES[celebration.ability] || {
    name: "Способность",
    description: "",
    symbol: "★"
  };
  const reduced = prefersReducedMotion();
  const elapsed = Math.max(
    0,
    (celebration.duration || 80) - celebration.timer
  );
  const pop = reduced ? 1 : Math.min(1, 0.82 + (elapsed / 10) * 0.18);
  const pulse = reduced ? 1 : 1 + 0.04 * Math.sin(Date.now() / 120);

  ctx.save();
  ctx.fillStyle = withAlpha(C.bg, 0.58);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawUiEffects(ctx);

  const panelW = 640;
  const panelH = 270;
  const x = (canvas.width - panelW) / 2;
  const y = (canvas.height - panelH) / 2;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(pop, pop);
  ctx.translate(-canvas.width / 2, -canvas.height / 2);

  drawGlow(canvas.width / 2, canvas.height / 2, 320, "rgba(255, 230, 150, 0.4)");

  ctx.fillStyle = withAlpha(C.surface, 0.97);
  ctx.fillRect(x, y, panelW, panelH);
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.accent;
  ctx.strokeRect(x, y, panelW, panelH);

  const badgeX = x + 88;
  const badgeY = y + panelH / 2;

  ctx.fillStyle = "rgba(159, 232, 255, 0.38)";
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 46 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.fg;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = uiFont(34, "800", "display");
  ctx.fillStyle = C.fg;
  ctx.fillText(info.symbol || "★", badgeX, badgeY + 2);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = uiFont(16, "800");
  ctx.fillStyle = C.accent;
  ctx.fillText("НОВАЯ СПОСОБНОСТЬ!", x + 160, y + 68);

  ctx.font = uiFont(40, "800", "display");
  ctx.fillStyle = C.fg;
  ctx.fillText(info.name, x + 158, y + 124, panelW - 190);

  ctx.font = uiFont(16, "600");
  ctx.fillStyle = C.fg2;
  ctx.fillText(info.description || "", x + 160, y + 172, panelW - 190);

  ctx.font = uiFont(14, "600");
  ctx.fillStyle = C.muted;
  ctx.fillText("Продолжаем через мгновение…", x + 160, y + 220);

  ctx.restore();
  ctx.restore();
}

function drawOverlays() {
  const C = getUiPalette();

  if (state.abilityCelebration) {
    drawAbilityCelebration();
    return;
  }

  if (state.paused) {
    ctx.fillStyle = withAlpha(C.bg, 0.9);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawOverlayTitle(state.uiTitle, "Можно передохнуть");
    drawUiButtons();

    drawCenteredText(
      state.uiHint,
      canvas.width / 2,
      canvas.height - 26,
      uiFont(16, "600"),
      C.fg2
    );
    return;
  }

  if (state.gameOver) {
    ctx.fillStyle = withAlpha(C.bg, 0.96);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawOverlayTitle(state.uiTitle, state.uiSubtitle, C.danger);
    drawUiButtons();

    drawCenteredText(
      state.uiHint,
      canvas.width / 2,
      canvas.height - 26,
      uiFont(16, "600"),
      C.fg2
    );
    return;
  }

  if (state.gameFinished) {
    ctx.fillStyle = withAlpha(C.bg, 0.96);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawOverlayTitle(state.uiTitle, state.uiSubtitle, C.success);
    drawUiButtons();

    drawCenteredText(
      state.uiHint,
      canvas.width / 2,
      canvas.height - 26,
      uiFont(16, "600"),
      C.fg2
    );
    return;
  }

  if (state.levelComplete) {
    ctx.fillStyle = withAlpha(C.bg, 0.96);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawUiEffects(ctx);

    const result = state.lastLevelResult;
    const stars = result ? result.stars : 1;

    drawCenteredText(
      "УРОВЕНЬ ПРОЙДЕН!",
      canvas.width / 2,
      148,
      uiFont(42, "800", "display"),
      C.success
    );

    drawCenteredText(
      `Время: ${formatTimeFrames(state.levelTimerFrames)}`,
      canvas.width / 2,
      202,
      uiFont(24, "600"),
      C.fg2
    );

    drawCenteredText(
      `Монеты: ${state.coinsTaken}/${state.coinsTotal}   Жизни: ${state.lives}`,
      canvas.width / 2,
      238,
      uiFont(20, "600"),
      C.fg
    );

    drawCenteredText(
      `Звёзды: ${getStarsText(stars)}`,
      canvas.width / 2,
      290,
      uiFont(36, "800", "display"),
      C.accent
    );

    if (state.levelSource === "bigworld" && state.lastBigWorldReward) {
      const gains = state.lastBigWorldReward;
      const parts = [];

      if (gains.bankCoins > 0) {
        parts.push(`+${gains.bankCoins} в копилку`);
      }

      if (gains.abilityGained) {
        parts.push(
          `Способность: ${ABILITIES[gains.abilityGained]?.name || gains.abilityGained}!`
        );
      }

      if (gains.beamGained) {
        parts.push("Луч мира зажжён!");
      }

      if (gains.secretBonus > 0) {
        parts.push(`Секрет: +${gains.secretBonus} монет`);
      }

      if (parts.length > 0) {
        drawCenteredText(
          parts.join(" · "),
          canvas.width / 2,
          326,
          uiFont(18, "800"),
          C.fg,
          canvas.width - 80
        );
      }
    }

    const credit = [
      state.currentLevelAuthor ? `Автор: ${state.currentLevelAuthor}` : "",
      state.currentLevelNote
    ]
      .filter(Boolean)
      .join(" · ");

    if (credit) {
      const creditY =
        state.levelSource === "bigworld" && state.lastBigWorldReward
          ? 352
          : 322;

      drawCenteredText(
        credit,
        canvas.width / 2,
        creditY,
        uiFont(17, "600"),
        C.fg2,
        canvas.width - 80
      );
    }

    if (result && result.saved && result.bestTimeFrames !== null) {
      if (result.newBestTime) {
        drawCenteredText(
          "Новый рекорд времени!",
          canvas.width / 2,
          352,
          uiFont(18, "800"),
          C.success
        );
      }

      drawCenteredText(
        `Лучшее: ${formatTimeFrames(result.bestTimeFrames)} · жизни: ${result.bestLives}`,
        canvas.width / 2,
        result.newBestTime ? 376 : 354,
        uiFont(18, "600"),
        C.fg2
      );
    }

    const nextText =
      state.levelSource === "bigworld"
        ? "Возврат к карте мира..."
        : state.currentLevelIndex + 1 < state.gameLevels.length
          ? "Переход на следующий уровень..."
          : "Завершение игры...";

    drawCenteredText(
      nextText,
      canvas.width / 2,
      408,
      uiFont(22, "600"),
      C.fg2
    );
  }
}

// ============================================
// МИР
// ============================================

function drawIceBlock(solid) {
  ctx.save();
  ctx.fillStyle = "#bfeaf8";
  ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.moveTo(solid.x + 6, solid.y + 10);
  ctx.lineTo(solid.x + solid.w * 0.55, solid.y + 2);
  ctx.lineTo(solid.x + solid.w - 8, solid.y + 12);
  ctx.lineTo(solid.x + 10, solid.y + solid.h - 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#4b9fc0";
  ctx.lineWidth = 2;
  ctx.strokeRect(solid.x + 1, solid.y + 1, solid.w - 2, solid.h - 2);
  ctx.restore();
}

function drawWindsAndSpikes(inView) {
  const reducedMotion = prefersReducedMotion();
  const time = Date.now();

  for (const wind of state.winds || []) {
    if (!inView(wind)) continue;
    ctx.save();
    ctx.fillStyle = "rgba(150, 235, 255, 0.16)";
    ctx.fillRect(wind.x, wind.y, wind.w, wind.h);
    ctx.strokeStyle = "rgba(210, 248, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const shift = reducedMotion ? 0 : (time * 0.04) % 24;

    for (let index = 0; index < 2; index++) {
      const x = wind.x + 14 + index * 18;
      const y = wind.y + wind.h - 8 - shift - index * 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 14);
      ctx.moveTo(x - 4, y - 10);
      ctx.lineTo(x, y - 14);
      ctx.lineTo(x + 4, y - 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const spike of state.movingSpikes || []) {
    if (!inView(spike)) continue;
    drawSprite("movingSpike", "#ffb35c", spike.x, spike.y, spike.w, spike.h);
  }
}

function drawTorch(torch, reducedMotion, timeMs) {
  const cx = torch.x + torch.w / 2;
  const cy = torch.y + torch.h * 0.36;

  if (torch.lit) {
    const flicker = reducedMotion ? 1 : 1 + 0.08 * Math.sin(timeMs / 90 + torch.x);
    drawGlow(cx, cy, 62 * flicker, "rgba(255, 176, 80, 0.34)");
  }

  drawSprite("torch", "#7a4d27", torch.x, torch.y, torch.w, torch.h);

  if (!torch.lit) {
    return;
  }

  const flicker = reducedMotion ? 0 : Math.sin(timeMs / 85 + torch.x * 0.07) * 2;
  ctx.save();
  ctx.fillStyle = "#ff9d3d";
  ctx.beginPath();
  ctx.moveTo(cx, torch.y + 2 + flicker * 0.4);
  ctx.quadraticCurveTo(cx + 10, torch.y + 12, cx + 5, torch.y + 20);
  ctx.quadraticCurveTo(cx, torch.y + 23, cx - 5, torch.y + 20);
  ctx.quadraticCurveTo(cx - 10, torch.y + 12, cx, torch.y + 2 + flicker * 0.4);
  ctx.fill();
  ctx.fillStyle = "#ffe28a";
  ctx.beginPath();
  ctx.moveTo(cx, torch.y + 8 + flicker * 0.3);
  ctx.quadraticCurveTo(cx + 5, torch.y + 15, cx + 2.5, torch.y + 19);
  ctx.quadraticCurveTo(cx, torch.y + 21, cx - 2.5, torch.y + 19);
  ctx.quadraticCurveTo(cx - 5, torch.y + 15, cx, torch.y + 8 + flicker * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawGlow(x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);

  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawNewObjects(time) {
  for (const pickup of state.abilityPickups) {
    if (pickup.taken) {
      continue;
    }

    const bob = time ? Math.sin(time / 350 + pickup.x) * 4 : 0;
    const cx = pickup.x + pickup.w / 2;
    const cy = pickup.y + pickup.h / 2 + bob;

    drawGlow(cx, cy, 34, "rgba(159, 232, 255, 0.35)");

    if (pickup.ability === "push") {
      drawSprite(
        "abilityPush",
        "#5fc7e8",
        pickup.x + 4,
        pickup.y + 4 + bob,
        pickup.w - 8,
        pickup.h - 8
      );
    } else {
      ctx.fillStyle = "#9fe8ff";
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const relic of state.relics) {
    if (relic.taken) {
      continue;
    }

    const bob = time ? Math.sin(time / 420 + relic.x) * 4 : 0;
    const cx = relic.x + relic.w / 2;
    const cy = relic.y + relic.h / 2 + bob;

    drawGlow(cx, cy, 38, "rgba(255, 215, 94, 0.4)");
    drawSprite(
      "relic",
      "#ffd75e",
      relic.x + 2,
      relic.y + 2 + bob,
      relic.w - 4,
      relic.h - 4
    );
  }

  for (const block of state.pushBlocks) {
    drawSprite("pushBlock", "#9a9284", block.x, block.y, block.w, block.h);
  }

  for (const gate of state.gates) {
    const timed = gate.group === "timed";
    const gold = gate.group === "gold";
    const name = timed ? "timedGate" : gold ? "gateGold" : "gateBlue";

    ctx.save();

    if (gate.open) {
      ctx.globalAlpha = 0.22;
    }

    drawSprite(
      name,
      timed ? "#ffd27f" : gold ? "#d99a2b" : "#5a9de0",
      gate.x,
      gate.y,
      gate.w,
      gate.h
    );
    ctx.restore();
  }

  for (const sw of state.switches) {
    const timed = sw.group === "timed";
    const gold = sw.group === "gold";
    const name = timed ? "timedSwitch" : gold ? "switchGold" : "switchBlue";
    const pressed = sw.on ? 4 : 0;

    if (sw.on) {
      drawGlow(
        sw.x + sw.w / 2,
        sw.y + sw.h / 2,
        30,
        timed
          ? "rgba(255, 220, 140, 0.45)"
          : gold
            ? "rgba(255, 220, 120, 0.35)"
            : "rgba(140, 200, 255, 0.35)"
      );
    }

    drawSprite(
      name,
      timed ? "#ffd27f" : gold ? "#f1c40f" : "#3b82f6",
      sw.x,
      sw.y + pressed,
      sw.w,
      sw.h
    );
  }

}

function drawWorld() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const camX = clamp(
    player.x + player.w / 2 - canvas.width / 2,
    0,
    Math.max(0, state.levelWidth - canvas.width)
  );

  const camY = clamp(
    player.y + player.h / 2 - canvas.height / 2,
    0,
    Math.max(0, state.levelHeight - canvas.height)
  );

  const biomeKit = getBiomeKit(state.currentBiome);
  const reducedMotion = prefersReducedMotion();
  const timeMs = Date.now();

  drawBackground(ctx, biomeKit, camX, camY, timeMs, reducedMotion);

  // Рисуем только то, что попадает в кадр: на больших картах
  // это экономит сотни вызовов drawImage каждый кадр.
  const view = {
    x: camX - 64,
    y: camY - 64,
    w: canvas.width + 128,
    h: canvas.height + 128
  };

  const inView = item => {
    // Подстраховка: объект без размеров считаем точкой и не теряем
    const w = Number.isFinite(item.w) ? item.w : 1;
    const h = Number.isFinite(item.h) ? item.h : 1;

    return (
      item.x + w > view.x &&
      item.x < view.x + view.w &&
      item.y + h > view.y &&
      item.y < view.y + view.h
    );
  };

  const shakeX =
    state.screenShake > 0
      ? (Math.random() * 2 - 1) * state.screenShake
      : 0;

  const shakeY =
    state.screenShake > 0
      ? (Math.random() * 2 - 1) * state.screenShake
      : 0;

  ctx.save();
  ctx.translate(
    -Math.round(camX + shakeX),
    -Math.round(camY + shakeY)
  );

  // Вода — фон под землёй, платформами и объектами: земля G перекрывает
  // воду, а монеты/ключи/реликвии под водой остаются видны сверху.
  drawWater(ctx, state.waters, biomeKit, timeMs, reducedMotion);

  const paintedBiomes = state.currentBiome === "grass" ||
    state.currentBiome === "forest" ||
    state.currentBiome === "caves" ||
    state.currentBiome === "sky" ||
    state.currentBiome === "castle" ||
    state.currentBiome === "storm" ||
    state.currentBiome === "hub";
  const solidCells = paintedBiomes ? collectSolidCells(state.solids) : null;
  const isSolidCell = (cx, cy) => solidCells.has(`${cx},${cy}`);

  for (const solid of state.solids) {
    if (!inView(solid)) continue;

    if (paintedBiomes && solid.w === TILE && solid.h === TILE) {
      const cx = Math.round(solid.x / TILE);
      const cy = Math.round(solid.y / TILE);
      const mask = getTileEdgeMask(isSolidCell, cx, cy);
      const variant = getTileVariant(cx, cy, 7);

      drawSolidTile(ctx, biomeKit, solid, mask, variant, reducedMotion ? 0 : timeMs);

      if (mask.top) {
        drawSolidDecor(ctx, biomeKit, solid, variant);
      }

      continue;
    }

    if (solid.slippery) {
      drawIceBlock(solid);
      continue;
    }

    // Верхний слой земли — с травой, остальной — просто земля
    const covered = solid.covered;

    if (state.currentBiome === "snow") {
      if (covered) {
        drawSprite(
          "snowDirt",
          "#7896a8",
          solid.x,
          solid.y,
          solid.w,
          solid.h
        );
      } else {
        drawSprite(
          "snowGround",
          "#eaf7ff",
          solid.x,
          solid.y,
          solid.w,
          solid.h
        );
      }
    } else if (state.currentBiome === "castle") {
      if (covered) {
        drawSprite(
          "castleDirt",
          "#34333d",
          solid.x,
          solid.y,
          solid.w,
          solid.h
        );
      } else {
        drawSprite(
          "castleGround",
          "#4b4a55",
          solid.x,
          solid.y,
          solid.w,
          solid.h
        );
      }
    } else if (covered) {
      drawSprite("dirt", "#5a3617", solid.x, solid.y, solid.w, solid.h);
    } else {
      drawSprite("ground", "#7a4f2a", solid.x, solid.y, solid.w, solid.h);
    }
  }

  for (const platform of state.movingPlatforms) {
    if (!inView(platform)) continue;
    drawSprite(
      "moving",
      "#8e44ad",
      platform.x,
      platform.y,
      platform.w,
      platform.h
    );
  }

  for (const platform of state.fallingPlatforms) {
    if (!inView(platform)) continue;
    drawFallingPlatform(platform);
  }

  for (const platform of state.oneWayPlatforms) {
    if (!inView(platform)) continue;
    drawOneWayPlatform(platform);
  }

  for (const block of state.breakableBlocks) {
    if (!inView(block)) continue;
    drawBreakable(block);
  }

  for (const ladder of state.ladders) {
    if (!inView(ladder)) continue;
    drawLadder(ladder);
  }

  for (const anchor of state.anchors) {
    if (!inView(anchor)) continue;
    drawSprite("anchor", "#8be9ff", anchor.x, anchor.y, anchor.w, anchor.h);
  }

  for (const door of state.doors) {
    if (!inView(door)) continue;
    drawDoor(door);
  }

  for (const checkpoint of state.checkpoints) {
    if (!inView(checkpoint)) continue;
    drawCheckpoint(checkpoint);
  }

  for (const key of state.keyItems) {
    if (!inView(key)) continue;
    drawKey(key);
  }

  for (const spike of state.spikes) {
    if (!inView(spike)) continue;
    drawSpike(spike);
  }

  for (const spring of state.springs) {
    if (!inView(spring)) continue;
    drawSpring(spring);
  }

  for (const saw of state.saws) {
    if (!inView(saw)) continue;
    drawSaw(saw);
  }

  for (const cannon of state.cannons) {
    if (!inView(cannon)) continue;
    drawCannon(cannon);
  }

  drawNewObjects(reducedMotion ? 0 : Date.now());

  for (const coin of state.coins) {
    if (!inView(coin)) continue;
    const bob = reducedMotion
      ? 0
      : Math.sin(Date.now() / SETTINGS.coinBobSpeed + coin.x) *
        SETTINGS.coinBobAmount;

    drawSprite("coin", "#ffd23d", coin.x, coin.y + bob, coin.w, coin.h);

    // Блик на монете пробегает время от времени.
    if (!reducedMotion && Math.floor(Date.now() / 160 + coin.x) % 6 === 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(coin.x + coin.w * 0.32, coin.y + bob + coin.h * 0.3, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const enemy of state.enemies) {
    if (!inView(enemy)) continue;
    drawEnemy(enemy);
  }

  for (const bullet of state.bullets) {
    if (!inView(bullet)) continue;
    drawBullet(bullet);
  }

  for (const exit of state.exits) {
    if (!inView(exit)) continue;
    drawExit(exit);
  }

  for (const torch of state.torches || []) {
    if (!inView(torch)) continue;
    drawTorch(torch, reducedMotion, timeMs);
  }

  drawWindsAndSpikes(inView);
  drawBoss();
  drawParticles(ctx);

  // После потери жизни игрок мигает
  const blinking =
    state.invulnerableTimer > 0 && Math.floor(state.invulnerableTimer / 5) % 2 === 0;

  if (!blinking) {
    const now = reducedMotion ? 0 : Date.now();
    const walking = player.onGround && Math.abs(player.vx) > 0.5;
    let scaleX = 1;
    let scaleY = 1;
    let rotation = 0;
    let offsetY = 0;

    if (state.levelComplete) {
      // Победный подскок на финише.
      offsetY = -Math.abs(Math.sin(now / 150)) * 5;
    } else if (state.gliding) {
      const sway = Math.sin(now / 180) * 0.04;
      scaleX = 1.06;
      scaleY = 0.94;
      rotation = clamp(player.vx * 0.03, -0.24, 0.24) + sway;
    } else if (!player.onGround) {
      const stretch = Math.min(0.14, Math.abs(player.vy) * 0.008);
      scaleY = 1 + stretch;
      scaleX = 1 - stretch * 0.5;
      rotation = clamp(player.vx * 0.012, -0.1, 0.1);
    } else if (walking) {
      const bob = Math.sin(now / 90);
      offsetY = Math.abs(bob) * -1.2;
      scaleY = 1 - Math.abs(bob) * 0.035;
      scaleX = 1 + Math.abs(bob) * 0.025;
      rotation = clamp(player.vx * 0.018, -0.12, 0.12);
    } else {
      const breathe = Math.sin(now / 600);
      scaleY = 1 + breathe * 0.015;
      scaleX = 1 - breathe * 0.01;

      // Редкое «моргание» лёгким приседанием.
      if (!reducedMotion && Math.floor(now / 130) % 40 === 0) {
        scaleY *= 0.9;
      }
    }

    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2 + offsetY);
    ctx.rotate(rotation);
    ctx.scale(scaleX * (player.facing || 1), scaleY);

    if (state.gliding) {
      // Раскрытые крылья планера за спиной.
      ctx.fillStyle = "rgba(255, 240, 200, 0.82)";
      ctx.strokeStyle = "rgba(122, 86, 52, 0.85)";
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 8, -4);
        ctx.quadraticCurveTo(side * (player.w * 0.72), -16, side * (player.w * 0.6), 6);
        ctx.quadraticCurveTo(side * (player.w * 0.36), 2, side * 8, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    const customSkin = getActiveSkinCanvas();

    if (customSkin) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        customSkin,
        -player.w / 2,
        -player.h / 2,
        player.w,
        player.h
      );
      ctx.restore();
    } else {
      drawSprite(
        "player",
        "#3aa6ff",
        -player.w / 2,
        -player.h / 2,
        player.w,
        player.h
      );
    }
    ctx.restore();
  }

  // Нить крюка от игрока к точке якоря, пока идёт подтягивание.
  if (state.hookPull) {
    ctx.save();
    ctx.strokeStyle = "rgba(191, 239, 255, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(player.x + player.w / 2, player.y + player.h / 2);
    ctx.lineTo(state.hookPull.x, state.hookPull.y);
    ctx.stroke();
    ctx.restore();
  }

  drawEffectOverlay(ctx);

  ctx.restore();

  const rawFlash =
    state.currentBiome === "storm"
      ? getLightningBrightness(state.lightningFlash)
      : 0;
  const lightningBrightness = reducedMotion ? rawFlash * 0.35 : rawFlash;
  const baseAmbient =
    state.levelDark || state.currentBiome === "storm"
      ? 1
      : biomeKit.ambient;
  const lightingKit = {
    ...biomeKit,
    ambient: baseAmbient * (1 - lightningBrightness * 0.96)
  };
  const lights = collectLights(state, lightingKit, state.tuning, player);
  const screenLights = lights.map(light => ({
    ...light,
    x: light.x - camX - shakeX,
    y: light.y - camY - shakeY
  }));

  drawLighting(
    ctx,
    canvas.width,
    canvas.height,
    lightingKit,
    screenLights,
    reducedMotion
  );

  if (lightningBrightness > 0) {
    drawLightningFlash(
      ctx,
      canvas.width,
      canvas.height,
      lightningBrightness,
      state.lightningSeed,
      reducedMotion
    );
  }

  drawScreenFlash(ctx);
  drawWeather(ctx, biomeKit, camX, camY, Date.now(), reducedMotion);
  drawSwitchPrompt(camX, camY, shakeX, shakeY);
}

function drawLightningFlash(ctx, width, height, brightness, seed, reducedMotion) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = `rgba(185, 205, 255, ${Math.min(0.32, brightness * 0.22)})`;
  ctx.fillRect(0, 0, width, height);

  if (!reducedMotion) {
    const fraction = (((seed || 1) % 97) + 1) / 98;
    const baseX = width * (0.22 + fraction * 0.56);
    const steps = 7;

    ctx.strokeStyle = `rgba(238, 244, 255, ${Math.min(1, 0.55 + brightness * 0.45)})`;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(160, 190, 255, 0.95)";
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3.5;

    ctx.beginPath();
    ctx.moveTo(baseX, 0);

    for (let index = 1; index <= steps; index++) {
      const sway = Math.sin((seed || 1) * 0.7 + index * 2.1) * (10 + index * 5);
      const jump = index % 2 === 0 ? 16 : -14;
      ctx.lineTo(
        baseX + sway + jump,
        (height * 0.7 * index) / steps
      );
    }

    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX + 10, height * 0.32);
    ctx.lineTo(baseX + 46, height * 0.46);
    ctx.lineTo(baseX + 28, height * 0.58);
    ctx.stroke();
  }

  ctx.restore();
}

// Подсказка про E рядом с якорем крюка или кнопкой-переключателем.
function drawSwitchPrompt(camX, camY, shakeX, shakeY) {
  if (state.levelComplete || state.paused) {
    return;
  }

  const anchor =
    state.abilities?.hook === true
      ? findNearbyAnchor(player, state.anchors, SETTINGS.hookRange)
      : null;
  const torch = anchor ? null : findNearbyTorch(player);
  const sw = anchor || torch ? null : findNearbySwitch(player);
  const target = anchor || torch || sw;

  if (!target) {
    return;
  }

  const C = getUiPalette();
  const text = anchor
    ? "E — притянуться"
    : torch
      ? torch.lit
        ? "E — погасить"
        : "E — зажечь"
      : "E — нажать";
  const boxH = 28;

  ctx.save();
  ctx.font = uiFont(13, "800");
  const boxW = Math.ceil(ctx.measureText(text).width) + 28;
  const centerX = target.x + target.w / 2 - camX - shakeX;
  const boxX = clamp(centerX - boxW / 2, 10, canvas.width - boxW - 10);
  const boxY = clamp(target.y - 38 - camY - shakeY, 44, canvas.height - boxH - 10);

  ctx.fillStyle = "rgba(22, 22, 44, 0.84)";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = withAlpha(C.surface, 0.5);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.fillStyle = "#fff8d7";
  ctx.font = uiFont(13, "800");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, boxX + boxW / 2, boxY + boxH / 2 + 1);
  ctx.restore();
}

export function drawGame() {
  if (state.gameState === "stats") {
    drawStatsScreen();
    return;
  }

  if (state.gameState === "levels") {
    drawLevelMapScreen();
    return;
  }

  if (state.gameState === "hub") {
    const reducedMotion = prefersReducedMotion();
    const nowMs = Date.now();

    drawHub(
      ctx,
      canvas.width,
      canvas.height,
      state.profile,
      isDialogueOpen() || state.shopOpen ? null : state.hubNearby || null,
      nowMs,
      reducedMotion
    );

    if (isDialogueOpen()) {
      drawDialogue(
        ctx,
        canvas.width,
        canvas.height,
        state.dialogue,
        nowMs,
        reducedMotion
      );
    } else if (state.shopOpen) {
      drawShop(
        ctx,
        canvas.width,
        canvas.height,
        getShopView(state.profile),
        state.shopIndex,
        state.profile.bank
      );
    }

    return;
  }

  if (state.gameState !== "playing") {
    drawMenuScreen();
    return;
  }

  drawWorld();
  drawHud();
  drawOverlays();
}
