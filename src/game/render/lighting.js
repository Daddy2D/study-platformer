// ============================================
// СВЕТ И ТЬМА
// ============================================
// collectLights — чистые данные для тестов; drawLighting рисует
// затемнение по ambient кита и вырезает светом источники.

import { SETTINGS } from "../../core/settings.js";
import { HERO_LIGHT_RADIUS as PLAYER_RADIUS } from "../../core/light-preview.js";

export const MAX_LIGHTS = 24;

export function collectLights(stateLike, kit, tuning, playerLike = stateLike?.player) {
  const lights = [];
  const player = playerLike;

  if (player) {
    const multiplier = tuning?.lightMultiplier || 1;

    lights.push({
      x: player.x + player.w / 2,
      y: player.y + player.h / 2,
      radius: PLAYER_RADIUS * multiplier,
      color: kit?.sky?.sunColor || "#ffe8b0",
      strength: 1
    });
  }

  for (const checkpoint of stateLike?.checkpoints || []) {
    if (checkpoint.active) {
      lights.push({
        x: checkpoint.x + checkpoint.w / 2,
        y: checkpoint.y + checkpoint.h / 2,
        radius: 140,
        color: "#8fe3a1",
        strength: 0.85
      });
    }
  }

  for (const exit of stateLike?.exits || []) {
    lights.push({
      x: exit.x + exit.w / 2,
      y: exit.y + exit.h / 2,
      radius: 120,
      color: kit?.tiles?.accent || "#ffd75e",
      strength: 0.8
    });
  }

  for (const bullet of stateLike?.bullets || []) {
    lights.push({
      x: bullet.x + bullet.w / 2,
      y: bullet.y + bullet.h / 2,
      radius: 60,
      color: "#ffb347",
      strength: 0.7
    });
  }

  for (const pickup of stateLike?.abilityPickups || []) {
    if (!pickup.taken) {
      lights.push({
        x: pickup.x + pickup.w / 2,
        y: pickup.y + pickup.h / 2,
        radius: 90,
        color: "#9fe8ff",
        strength: 0.8
      });
    }
  }

  for (const relic of stateLike?.relics || []) {
    if (!relic.taken) {
      lights.push({
        x: relic.x + relic.w / 2,
        y: relic.y + relic.h / 2,
        radius: 90,
        color: "#ffd75e",
        strength: 0.85
      });
    }
  }

  for (const torch of stateLike?.torches || []) {
    if (torch.lit) {
      lights.push({
        x: torch.x + torch.w / 2,
        y: torch.y + torch.h / 2,
        radius: SETTINGS.torchLightRadius || 200,
        color: "#ffbe6b",
        strength: 0.95
      });
    }
  }

  for (const water of (stateLike?.waters || []).slice(0, 8)) {
    lights.push({
      x: water.x + water.w / 2,
      y: water.y + Math.min(water.h / 2, 12),
      radius: 130,
      color: "#7fe8ff",
      strength: 0.55
    });
  }

  return lights.slice(0, MAX_LIGHTS);
}

let lightCanvas = null;
let lightCtx = null;

// Координаты в lights — экранные (уже без камеры).
export function drawLighting(ctx, width, height, kit, lights = [], reducedMotion = false) {
  if (!kit || !(kit.ambient > 0)) {
    return;
  }

  if (typeof document === "undefined") {
    return;
  }

  const scale = 0.5;
  const bufferWidth = Math.max(1, Math.ceil(width * scale));
  const bufferHeight = Math.max(1, Math.ceil(height * scale));

  if (!lightCanvas) {
    lightCanvas = document.createElement("canvas");
    lightCtx = lightCanvas.getContext("2d");
  }

  if (lightCanvas.width !== bufferWidth) {
    lightCanvas.width = bufferWidth;
  }

  if (lightCanvas.height !== bufferHeight) {
    lightCanvas.height = bufferHeight;
  }

  lightCtx.clearRect(0, 0, bufferWidth, bufferHeight);
  lightCtx.fillStyle = `rgba(7, 14, 26, ${kit.ambient})`;
  lightCtx.fillRect(0, 0, bufferWidth, bufferHeight);
  lightCtx.globalCompositeOperation = "destination-out";

  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  const pulse = reducedMotion ? 1 : 1 + 0.04 * Math.sin(now / 450);

  for (const light of lights) {
    const cx = light.x * scale;
    const cy = light.y * scale;
    const radius = Math.max(1, (light.radius || 0) * scale * pulse);
    const strength = Math.max(0, Math.min(1, light.strength ?? 1));
    const gradient = lightCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);

    gradient.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, strength)})`);
    gradient.addColorStop(0.55, `rgba(0, 0, 0, ${0.55 * strength})`);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    lightCtx.fillStyle = gradient;
    lightCtx.beginPath();
    lightCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    lightCtx.fill();
  }

  lightCtx.globalCompositeOperation = "source-over";
  ctx.drawImage(lightCanvas, 0, 0, width, height);

  // Мягкие тёплые блики поверх тьмы.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (const light of lights.slice(0, 8)) {
    const radius = (light.radius || 0) * 0.5;

    if (radius <= 0) {
      continue;
    }

    const strength = Math.max(0, Math.min(1, light.strength ?? 1));
    const gradient = ctx.createRadialGradient(
      light.x,
      light.y,
      0,
      light.x,
      light.y,
      radius
    );

    gradient.addColorStop(0, `rgba(255, 236, 190, ${0.1 * strength})`);
    gradient.addColorStop(1, "rgba(255, 236, 190, 0)");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(light.x, light.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
