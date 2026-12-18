import { state } from "./state.js";
import { getUiPalette, uiFont } from "./ui-palette.js";

// ============================================
// ЭФФЕКТЫ
// ============================================
// Векторный «сок» по мотивам pixelfx: искры, кольца, вспышки,
// конфетти и всплывающие очки. Рисуем кодом, без картинок.

const MAX_PARTICLES = 280;
const MAX_CONFETTI = 140;
const MAX_UI_CONFETTI = 160;
const MAX_TEXTS = 24;
const MAX_RINGS = 24;
const MAX_FLASHES = 24;
const MAX_SCREEN_FLASHES = 6;

export const EFFECT_LIMITS = {
  particles: MAX_PARTICLES,
  confetti: MAX_CONFETTI,
  uiConfetti: MAX_UI_CONFETTI,
  texts: MAX_TEXTS,
  rings: MAX_RINGS,
  flashes: MAX_FLASHES,
  screenFlashes: MAX_SCREEN_FLASHES
};

let effectParticles = [];
let effectRings = [];
let effectFlashes = [];
let effectTexts = [];
let effectConfetti = [];
let effectUiConfetti = [];
let effectScreenFlashes = [];

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function trim(list, limit) {
  if (list.length > limit) {
    list.splice(0, list.length - limit);
  }
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function range(min, max) {
  return min + Math.random() * (max - min);
}

export function resetEffects() {
  effectParticles = [];
  effectRings = [];
  effectFlashes = [];
  effectTexts = [];
  effectConfetti = [];
  effectUiConfetti = [];
  effectScreenFlashes = [];
  state.screenShake = 0;
}

export function addScreenShake(amount) {
  const scale = prefersReducedMotion() ? 0.35 : 1;
  state.screenShake = Math.max(state.screenShake, amount * scale);
}

export function getEffectStats() {
  return {
    particles: effectParticles.length,
    rings: effectRings.length,
    flashes: effectFlashes.length,
    texts: effectTexts.length,
    confetti: effectConfetti.length,
    uiConfetti: effectUiConfetti.length,
    screenFlashes: effectScreenFlashes.length
  };
}

// ============================================
// СПАВН
// ============================================

export function spawnBurst(x, y, options = {}) {
  const colors = options.colors || [options.color || "#ffffff"];
  const count = Math.max(0, Math.round(options.count ?? 8));
  const speed = options.speed ?? 2.2;
  const gravity = options.gravity ?? 0.12;
  const shape = options.shape || "spark";
  const layer = options.layer || "front";
  const lifeMin = Array.isArray(options.life) ? options.life[0] : options.life ?? 22;
  const lifeMax = Array.isArray(options.life) ? options.life[1] : options.life ?? 42;
  const sizeMin = Array.isArray(options.size) ? options.size[0] : options.size ?? 2;
  const sizeMax = Array.isArray(options.size) ? options.size[1] : options.size ?? 5;

  for (let index = 0; index < count; index++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * range(0.35, 1.2);
    const life = range(lifeMin, lifeMax);

    effectParticles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - (options.lift ?? 1.2),
      gravity,
      life,
      maxLife: life,
      size: range(sizeMin, sizeMax),
      color: pick(colors),
      shape,
      layer,
      angle: Math.random() * Math.PI * 2,
      spin: range(-0.22, 0.22)
    });
  }

  trim(effectParticles, MAX_PARTICLES);
}

export function spawnParticles(x, y, color, count = 6, speed = 2) {
  spawnBurst(x, y, {
    colors: [color],
    count,
    speed,
    gravity: 0.12,
    life: [22, 42],
    size: [2, 5],
    shape: "dot",
    layer: "back"
  });
}

export function spawnRing(x, y, color, options = {}) {
  const life = options.life ?? 20;

  effectRings.push({
    x,
    y,
    color,
    radius: options.radius ?? 6,
    speed: options.speed ?? 3.5,
    width: options.width ?? 3,
    life,
    maxLife: life
  });

  trim(effectRings, MAX_RINGS);
}

export function spawnFlash(x, y, color, options = {}) {
  const life = options.life ?? 14;

  effectFlashes.push({
    x,
    y,
    color,
    radius: options.radius ?? 22,
    life,
    maxLife: life
  });

  trim(effectFlashes, MAX_FLASHES);
}

export function spawnFloatingText(x, y, text, color = "#ffd23d", options = {}) {
  const life = options.life ?? 55;

  effectTexts.push({
    x,
    y,
    text,
    color,
    life,
    maxLife: life,
    vy: options.vy ?? -0.8
  });

  trim(effectTexts, MAX_TEXTS);
}

export function spawnConfetti(x, y, count = 80) {
  const palette = getUiPalette();
  const colors = [
    palette.accent,
    palette.success,
    palette.danger,
    palette.warn,
    "#ffd23d",
    "#3aa6ff",
    "#b54bff"
  ];
  const amount = prefersReducedMotion() ? Math.min(count, 24) : count;

  for (let index = 0; index < amount; index++) {
    const life = range(80, 140);

    effectConfetti.push({
      x,
      y,
      vx: range(-3.8, 3.8),
      vy: range(-2.5, -6),
      gravity: 0.085,
      angle: Math.random() * Math.PI * 2,
      spin: range(-0.28, 0.28),
      w: range(5, 9),
      h: range(3, 6),
      color: pick(colors),
      life,
      maxLife: life
    });
  }

  trim(effectConfetti, MAX_CONFETTI);
}

export function spawnUiConfetti(width, height, count = 120) {
  const palette = getUiPalette();
  const colors = [
    palette.accent,
    palette.success,
    palette.danger,
    palette.warn,
    "#ffd23d",
    "#3aa6ff",
    "#b54bff"
  ];
  const amount = prefersReducedMotion() ? Math.min(count, 24) : count;

  for (let index = 0; index < amount; index++) {
    const life = range(100, 170);

    effectUiConfetti.push({
      x: width / 2 + range(-width * 0.3, width * 0.3),
      y: height * 0.4 + range(-40, 40),
      vx: range(-4, 4),
      vy: range(-8, -2),
      gravity: 0.12,
      angle: Math.random() * Math.PI * 2,
      spin: range(-0.3, 0.3),
      w: range(6, 10),
      h: range(3, 7),
      color: pick(colors),
      life,
      maxLife: life
    });
  }

  trim(effectUiConfetti, MAX_UI_CONFETTI);
}

export function spawnScreenFlash(color, alpha = 0.25, life = 18) {
  if (prefersReducedMotion()) {
    return;
  }

  effectScreenFlashes.push({ color, alpha, life, maxLife: life });
  trim(effectScreenFlashes, MAX_SCREEN_FLASHES);
}

export function spawnDust(x, y, count = 6) {
  spawnBurst(x, y, {
    colors: [
      "rgba(255, 255, 255, 0.8)",
      "rgba(255, 255, 255, 0.45)",
      "rgba(120, 100, 80, 0.35)"
    ],
    count,
    speed: 1.2,
    gravity: 0.02,
    life: [18, 30],
    size: [3, 6],
    shape: "dot",
    layer: "back",
    lift: 0.4
  });
}

// ============================================
// ГОТОВЫЕ СЦЕНАРИИ
// ============================================

export function spawnCoinBurst(x, y) {
  spawnRing(x, y, "#ffd23d", { radius: 6, speed: 4, width: 3, life: 20 });
  spawnFlash(x, y, "#ffd23d", { radius: 22, life: 14 });
  spawnBurst(x, y, {
    colors: ["#fff4bc", "#ffd23d", "#f5b92c"],
    count: 10,
    speed: 2.4,
    gravity: 0.1,
    life: [18, 30],
    size: [2, 4],
    shape: "spark"
  });
  spawnFloatingText(x, y - 10, "+1", "#ffd23d");
}

export function spawnStompBurst(x, y) {
  spawnRing(x, y, "#ffffff", { radius: 8, speed: 4.5, width: 3, life: 18 });
  spawnBurst(x, y, {
    colors: ["#ffffff", "#ffd166", "#ff9f68"],
    count: 12,
    speed: 2.8,
    gravity: 0.14,
    life: [16, 28],
    size: [2, 5],
    shape: "spark"
  });
  spawnDust(x, y + 8, 5);
  spawnFloatingText(x, y - 8, "+5", "#ff9f68");
}

export function spawnBossHitBurst(x, y) {
  spawnRing(x, y, "#b54bff", { radius: 10, speed: 5, width: 4, life: 22 });
  spawnFlash(x, y, "#b54bff", { radius: 34, life: 16 });
  spawnBurst(x, y, {
    colors: ["#ffffff", "#d9a6ff", "#b54bff"],
    count: 16,
    speed: 3.4,
    gravity: 0.12,
    life: [18, 34],
    size: [2, 5],
    shape: "spark"
  });
  spawnFloatingText(x, y - 14, "+20", "#d9a6ff");
}

export function spawnMuzzleFlash(x, y, color = "#ffd166") {
  spawnFlash(x, y, color, { radius: 14, life: 9 });
  spawnBurst(x, y, {
    colors: [color, "#ffffff"],
    count: 6,
    speed: 2.2,
    gravity: 0.05,
    life: [8, 16],
    size: [2, 4],
    shape: "spark"
  });
}

export function spawnBulletImpact(x, y, color = "#ffd166") {
  spawnRing(x, y, color, { radius: 3, speed: 2.5, width: 2, life: 12 });
  spawnBurst(x, y, {
    colors: [color, "#ffffff"],
    count: 6,
    speed: 2,
    gravity: 0.1,
    life: [10, 20],
    size: [1.5, 3],
    shape: "spark"
  });
}

export function spawnBossDefeatBurst(x, y) {
  spawnConfetti(x, y, 120);
  spawnRing(x, y, "#ffffff", { radius: 12, speed: 7, width: 5, life: 30 });
  spawnFlash(x, y, "#ffd23d", { radius: 60, life: 24 });
  spawnBurst(x, y, {
    colors: ["#ffffff", "#ffd23d", "#b54bff", "#ff9f68"],
    count: 40,
    speed: 5,
    gravity: 0.16,
    life: [26, 50],
    size: [2, 6],
    shape: "spark"
  });
  spawnScreenFlash("#ffffff", 0.35, 22);
  spawnFloatingText(x, y - 24, "+100", "#ffd23d");
}

export function spawnBossPhaseBurst(x, y) {  spawnScreenFlash("#b54bff", 0.22, 16);
  spawnRing(x, y, "#b54bff", { radius: 14, speed: 6, width: 5, life: 26 });
  spawnBurst(x, y, {
    colors: ["#ffffff", "#d9a6ff", "#b54bff"],
    count: 24,
    speed: 4,
    gravity: 0.1,
    life: [22, 40],
    size: [2, 5],
    shape: "spark"
  });
}

export function spawnCheckpointBurst(x, y) {
  spawnRing(x, y, "#2ecc71", { radius: 8, speed: 4.5, width: 3, life: 24 });
  spawnFlash(x, y, "#2ecc71", { radius: 24, life: 16 });
  spawnBurst(x, y, {
    colors: ["#ffffff", "#7ef0a8", "#2ecc71"],
    count: 12,
    speed: 2.6,
    gravity: 0.06,
    life: [20, 34],
    size: [2, 4],
    shape: "star"
  });
  spawnFloatingText(x, y - 12, "Чекпоинт", "#2ecc71");
}

export function spawnKeyBurst(x, y) {
  spawnRing(x, y, "#f1c40f", { radius: 6, speed: 4, width: 3, life: 20 });
  spawnBurst(x, y, {
    colors: ["#fff4bc", "#f1c40f", "#ffd23d"],
    count: 10,
    speed: 2.3,
    gravity: 0.08,
    life: [18, 30],
    size: [2, 4],
    shape: "star"
  });
  spawnFloatingText(x, y - 10, "+1 ключ", "#f1c40f");
}

export function spawnDoorBurst(x, y) {
  spawnDust(x, y, 8);
  spawnBurst(x, y, {
    colors: ["#ffd166", "#fff4bc"],
    count: 8,
    speed: 2,
    gravity: 0.12,
    life: [18, 30],
    size: [2, 4],
    shape: "spark"
  });
}

export function spawnSpringBurst(x, y) {
  spawnRing(x, y, "#ffd166", { radius: 6, speed: 3.5, width: 3, life: 16 });
  spawnDust(x, y + 6, 6);
}

export function spawnJumpDust(x, y) {
  spawnDust(x, y, 4);
}

export function spawnLandingDust(x, y) {
  spawnDust(x, y, 7);
  spawnRing(x, y, "#ffffff", { radius: 4, speed: 3, width: 2, life: 14 });
}

export function spawnHurtBurst(x, y) {
  spawnScreenFlash("#e5484d", 0.22, 14);
  spawnBurst(x, y, {
    colors: ["#ffffff", "#ff8a8a", "#e5484d"],
    count: 14,
    speed: 3,
    gravity: 0.14,
    life: [18, 32],
    size: [2, 5],
    shape: "spark"
  });
}

export function spawnBreakBurst(x, y, color = "#c08a4a") {
  spawnBurst(x, y, {
    colors: [color, "#e0b37a", "#8a5a32"],
    count: 12,
    speed: 3,
    gravity: 0.18,
    life: [24, 42],
    size: [3, 6],
    shape: "debris"
  });
  spawnDust(x, y, 6);
}

// ============================================
// ЭФФЕКТЫ БОЛЬШОГО МИРА
// ============================================

function scaledCount(count) {
  return prefersReducedMotion() ? Math.max(2, Math.round(count * 0.4)) : count;
}

export function spawnSwitchBurst(x, y, color = "#f1c40f") {
  spawnRing(x, y, color, { radius: 4, speed: 2.4, width: 2, life: 14 });
  spawnBurst(x, y, {
    colors: [color, "#fff6c8"],
    count: scaledCount(8),
    speed: 1.6,
    gravity: 0.08,
    life: [10, 20],
    size: [1.5, 3],
    shape: "spark",
    lift: 0.6
  });
}

export function spawnGateBurst(x, y, color = "#f1c40f") {
  spawnBurst(x, y, {
    colors: [color, "#fff6c8"],
    count: scaledCount(10),
    speed: 1.4,
    gravity: 0.05,
    life: [14, 26],
    size: [2, 4],
    shape: "dot",
    layer: "back",
    lift: 0.3
  });
}

export function spawnPushDust(x, y) {
  spawnBurst(x, y, {
    colors: [
      "rgba(220, 210, 190, 0.8)",
      "rgba(160, 150, 130, 0.55)",
      "rgba(255, 255, 255, 0.35)"
    ],
    count: scaledCount(6),
    speed: 1.1,
    gravity: 0.02,
    life: [14, 24],
    size: [2, 5],
    shape: "dot",
    layer: "back",
    lift: 0.2
  });
}

export function spawnAbilityBurst(x, y) {
  spawnRing(x, y, "#9fe8ff", { radius: 6, speed: 4, width: 3, life: 22 });
  spawnFlash(x, y, "#d8f7ff", { radius: 34, life: 16 });
  spawnBurst(x, y, {
    colors: ["#9fe8ff", "#eafcff", "#5fc7e8"],
    count: scaledCount(18),
    speed: 3,
    gravity: 0.04,
    life: [18, 34],
    size: [2, 4],
    shape: "spark",
    lift: 1
  });
}

export function spawnAbilityCelebration(x, y, width = 0, height = 0) {
  if (width > 0 && height > 0) {
    spawnUiConfetti(width, height, 140);
  }

  spawnScreenFlash("#fff3b0", 0.3, 24);
  spawnRing(x, y, "#9fe8ff", { radius: 12, speed: 4.8, width: 4, life: 30 });
  spawnRing(x, y, "#ffffff", { radius: 6, speed: 3.2, width: 2, life: 24 });
  spawnFlash(x, y, "#eafcff", { radius: 56, life: 24 });

  const colors = ["#9fe8ff", "#fff3b0", "#ffd23d", "#ff8a3d", "#ffffff"];

  for (const [dx, dy] of [[0, 0], [-56, -18], [56, -18], [0, -46]]) {
    spawnBurst(x + dx, y + dy, {
      colors,
      count: scaledCount(12),
      speed: 4.2,
      gravity: 0.05,
      life: [26, 52],
      size: [2, 6],
      shape: "star",
      lift: 0.6
    });
  }
}

export function spawnRelicBurst(x, y) {
  spawnRing(x, y, "#ffd75e", { radius: 8, speed: 3.6, width: 3, life: 24 });
  spawnFlash(x, y, "#fff6c8", { radius: 40, life: 18 });
  spawnBurst(x, y, {
    colors: ["#ffd75e", "#fff6c2", "#ffb347"],
    count: scaledCount(20),
    speed: 2.8,
    gravity: 0.03,
    life: [20, 40],
    size: [2, 5],
    shape: "star",
    lift: 0.9
  });
}

export function spawnPortalBurst(x, y, color = "#8bd3ff") {
  spawnRing(x, y, color, { radius: 10, speed: 3.2, width: 3, life: 24 });
  spawnRing(x, y, "#ffffff", { radius: 4, speed: 2.2, width: 2, life: 18 });
  spawnBurst(x, y, {
    colors: [color, "#ffffff", "#c9f0ff"],
    count: scaledCount(16),
    speed: 2.4,
    gravity: 0.01,
    life: [18, 34],
    size: [2, 4],
    shape: "spark",
    lift: 0.6
  });
}

export function spawnLevelCompleteBurst(x, y, width = 0, height = 0) {
  if (width > 0 && height > 0) {
    spawnUiConfetti(width, height, 120);
  } else {
    spawnConfetti(x, y, 120);
  }

  spawnScreenFlash("#ffffff", 0.28, 18);
  spawnBurst(x, y, {
    colors: ["#ffffff", "#ffd23d", "#3aa6ff", "#2ecc71"],
    count: 28,
    speed: 4,
    gravity: 0.1,
    life: [24, 44],
    size: [2, 5],
    shape: "star"
  });
}

// ============================================
// ОБНОВЛЕНИЕ
// ============================================

export function updateEffects() {
  state.screenShake *= 0.86;

  if (state.screenShake < 0.3) {
    state.screenShake = 0;
  }

  for (const particle of effectParticles) {
    particle.life -= 1;
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.gravity;
    particle.vx *= 0.98;
    particle.angle += particle.spin;
  }

  for (const ring of effectRings) {
    ring.life -= 1;
    ring.radius += ring.speed;
  }

  for (const flash of effectFlashes) {
    flash.life -= 1;
  }

  for (const text of effectTexts) {
    text.life -= 1;
    text.y += text.vy;
    text.vy *= 0.98;
  }

  for (const piece of effectConfetti) {
    piece.life -= 1;
    piece.vy += piece.gravity;
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vx *= 0.99;
    piece.angle += piece.spin;
  }

  for (const piece of effectUiConfetti) {
    piece.life -= 1;
    piece.vy += piece.gravity;
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vx *= 0.99;
    piece.angle += piece.spin;
  }

  for (const flash of effectScreenFlashes) {
    flash.life -= 1;
  }

  effectParticles = effectParticles.filter(particle => particle.life > 0);
  effectRings = effectRings.filter(ring => ring.life > 0);
  effectFlashes = effectFlashes.filter(flash => flash.life > 0);
  effectTexts = effectTexts.filter(text => text.life > 0);
  effectConfetti = effectConfetti.filter(piece => piece.life > 0);
  effectUiConfetti = effectUiConfetti.filter(piece => piece.life > 0);
  effectScreenFlashes = effectScreenFlashes.filter(flash => flash.life > 0);
}

// ============================================
// ОТРИСОВКА
// ============================================

function drawParticleLayer(ctx, layer) {
  for (const particle of effectParticles) {
    if (particle.layer !== layer) {
      continue;
    }

    const alpha = Math.max(0, particle.life / particle.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (particle.shape === "dot") {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.shape === "spark") {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = Math.max(1, particle.size * 0.6);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.lineTo(
        particle.x - particle.vx * 1.8,
        particle.y - particle.vy * 1.8
      );
      ctx.stroke();
    } else if (particle.shape === "star") {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = Math.max(1, particle.size * 0.55);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(particle.x - particle.size, particle.y);
      ctx.lineTo(particle.x + particle.size, particle.y);
      ctx.moveTo(particle.x, particle.y - particle.size);
      ctx.lineTo(particle.x, particle.y + particle.size);
      ctx.stroke();
    } else {
      ctx.fillStyle = particle.color;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.angle);
      ctx.fillRect(-particle.size, -particle.size * 0.6, particle.size * 2, particle.size * 1.2);
    }

    ctx.restore();
  }
}

export function drawParticles(ctx) {
  drawParticleLayer(ctx, "back");

  for (const ring of effectRings) {
    const alpha = Math.max(0, ring.life / ring.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const flash of effectFlashes) {
    const alpha = Math.max(0, flash.life / flash.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = flash.color;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, flash.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawEffectOverlay(ctx) {
  drawParticleLayer(ctx, "front");

  for (const piece of effectConfetti) {
    const alpha = Math.max(0, Math.min(1, piece.life / 20));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
    ctx.restore();
  }

  for (const text of effectTexts) {
    const alpha = Math.max(0, text.life / text.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = uiFont(18, "800", "display");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20, 16, 25, 0.45)";
    ctx.strokeText(text.text, text.x, text.y);
    ctx.fillStyle = text.color;
    ctx.fillText(text.text, text.x, text.y);
    ctx.restore();
  }
}

export function drawUiEffects(ctx) {
  for (const piece of effectUiConfetti) {
    const alpha = Math.max(0, Math.min(1, piece.life / 20));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
    ctx.restore();
  }
}

export function drawScreenFlash(ctx) {
  for (const flash of effectScreenFlashes) {
    const alpha = Math.max(0, flash.life / flash.maxLife) * flash.alpha;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = flash.color;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }
}
