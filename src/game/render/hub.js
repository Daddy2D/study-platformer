// ============================================
// ОТРИСОВКА ХАБА «ПЕРЕКРЁСТОК»
// ============================================

import { TILE } from "../../core/settings.js";
import { state } from "../../core/state.js";
import { IMAGES } from "../../core/sprites.js";
import { getUiPalette, uiFont, withAlpha } from "../../core/ui-palette.js";
import { ABILITY_IDS, ABILITIES } from "../../data/abilities.js";
import { CLASSIC_WORLD, findWorld } from "../../data/worlds.js";
import { countBeams, isWorldUnlocked } from "../big-world.js";
import { player } from "../player.js";
import {
  HUB_LANTERN,
  HUB_OBJECTS,
  getHubPrompt,
  getHubWorldRoutes
} from "../hub-data.js";
import { getBiomeKit } from "./biomes.js";
import { drawBackground } from "./background.js";
import {
  collectSolidCells,
  drawSolidDecor,
  drawSolidTile,
  getTileEdgeMask,
  getTileVariant
} from "./tiles.js";
import { drawLighting, MAX_LIGHTS } from "./lighting.js";
import { getActiveSkinCanvas } from "../skin-render.js";

const PORTAL_COLORS = {
  classic: "#c9b79c",
  forest: "#5fbf6a",
  caves: "#5fc7e8",
  snow: "#a9dcff",
  sky: "#ffd166",
  castle: "#c05a5a",
  storm: "#b58cff"
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function drawImage(ctx, name, fallback, x, y, w, h) {
  const img = IMAGES[name];

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = fallback;
    ctx.fillRect(x, y, w, h);
  }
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

function drawGlow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);

  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function portalState(object, profile) {
  if (object.worldId === CLASSIC_WORLD.id) {
    return {
      color: PORTAL_COLORS.classic,
      ready: true,
      unlocked: true
    };
  }

  const world = findWorld(object.worldId);

  if (!world) {
    return { color: "#7d8496", ready: false, unlocked: false };
  }

  return {
    color: PORTAL_COLORS[object.worldId] || "#c9b79c",
    ready: world.ready,
    unlocked: isWorldUnlocked(profile, world)
  };
}

function drawPortal(ctx, object, profile, nowMs, reducedMotion) {
  const x = object.x * TILE;
  const y = object.y * TILE;
  const w = object.w * TILE;
  const h = object.h * TILE;
  const cx = x + w / 2;
  const { color, ready, unlocked } = portalState(object, profile);

  // Каменная арка
  ctx.fillStyle = "#3c3557";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(cx, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - 10, y + h);
  ctx.lineTo(x + w - 10, y + w / 2 + 2);
  ctx.arc(cx, y + w / 2 + 2, w / 2 - 10, 0, Math.PI, true);
  ctx.lineTo(x + 10, y + h);
  ctx.closePath();
  ctx.fill();

  // Внутренний проём
  const innerX = x + 12;
  const innerY = y + 16;
  const innerW = w - 24;
  const pulse = reducedMotion ? 1 : 1 + 0.06 * Math.sin(nowMs / 500 + object.x);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(innerX, y + h);
  ctx.lineTo(innerX, innerY + innerW / 2);
  ctx.arc(innerX + innerW / 2, innerY + innerW / 2, innerW / 2, Math.PI, 0);
  ctx.lineTo(innerX + innerW, y + h);
  ctx.closePath();
  ctx.clip();

  const gradient = ctx.createRadialGradient(
    cx,
    y + h * 0.58,
    4,
    cx,
    y + h * 0.58,
    innerW * 0.95 * pulse
  );

  if (unlocked) {
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.4, color);
    gradient.addColorStop(1, "#1b1a33");
  } else if (ready) {
    gradient.addColorStop(0, "#3b3558");
    gradient.addColorStop(1, "#151326");
  } else {
    gradient.addColorStop(0, "#6b6f82");
    gradient.addColorStop(1, "#2a2c3a");
  }

  ctx.fillStyle = gradient;
  ctx.fillRect(innerX, innerY, innerW, h - innerY);

  if (unlocked) {
    // Искры внутри портала
    for (let index = 0; index < 4; index++) {
      const phase = nowMs / 900 + index * 1.7 + object.x;
      const px = cx + Math.sin(phase) * innerW * 0.26;
      const py = y + h * 0.62 + Math.cos(phase * 1.3) * 16;

      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  if (!ready) {
    // Спящий мир: туман и сонные «z»
    ctx.fillStyle = "rgba(205, 210, 225, 0.25)";
    ctx.beginPath();
    ctx.ellipse(cx, y + h - 8, w * 0.42, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(235, 240, 250, 0.75)";
    ctx.font = uiFont(14, "800");
    ctx.textAlign = "center";
    const drift = reducedMotion ? 0 : Math.sin(nowMs / 700) * 3;

    ctx.fillText("z", cx - 8 + drift, y + h * 0.52 - 4);
    ctx.fillText("z", cx + 6 - drift, y + h * 0.52 - 20);
  } else if (!unlocked) {
    // Замок на закрытом портале
    const lockY = y + h * 0.58;

    ctx.fillStyle = "#f1c40f";
    ctx.fillRect(cx - 9, lockY, 18, 14);
    ctx.strokeStyle = "#f1c40f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, lockY, 7, Math.PI, 0);
    ctx.stroke();
  }
}


function drawFinaleGlow(ctx, nowMs, reducedMotion) {
  const x = HUB_LANTERN.x * TILE;
  const y = HUB_LANTERN.y * TILE;
  const w = HUB_LANTERN.w * TILE;
  const h = HUB_LANTERN.h * TILE;
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const pulse = reducedMotion ? 1 : 1 + 0.04 * Math.sin(nowMs / 700);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260 * pulse);
  glow.addColorStop(0, "rgba(255, 224, 150, 0.42)");
  glow.addColorStop(0.5, "rgba(255, 170, 90, 0.16)");
  glow.addColorStop(1, "rgba(255, 170, 90, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 260 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 226, 150, 0.30)";
  ctx.lineWidth = 6;
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2 + (reducedMotion ? 0 : nowMs / 5000);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 54, cy + Math.sin(angle) * 54);
    ctx.lineTo(cx + Math.cos(angle) * 150 * pulse, cy + Math.sin(angle) * 150 * pulse);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLantern(ctx, beams, nowMs, reducedMotion) {
  const x = HUB_LANTERN.x * TILE;
  const y = HUB_LANTERN.y * TILE;
  const w = HUB_LANTERN.w * TILE;
  const h = HUB_LANTERN.h * TILE;
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const pulse = reducedMotion ? 1 : 1 + 0.05 * Math.sin(nowMs / 600);

  drawGlow(ctx, cx, cy, (96 + beams * 34) * pulse, `rgba(255, 214, 130, ${0.3 + beams * 0.07})`);
  drawImage(ctx, "lanternHub", "#d9a94a", x, y, w, h);
}

function drawHubHud(ctx, width, profile) {
  const C = getUiPalette();
  const beams = countBeams(profile);
  const x = 10;
  const y = 10;
  const w = 372;
  const h = 34;

  ctx.save();
  ctx.fillStyle = withAlpha(C.surface, 0.92);
  roundedRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  let cursor = x + 14;

  drawImage(ctx, "coin", C.warn, cursor, y + 8, 18, 18);
  cursor += 24;
  ctx.fillStyle = C.fg;
  ctx.font = uiFont(14, "800");
  ctx.textAlign = "left";
  ctx.fillText(String(profile.bank), cursor, y + 23);
  cursor += 54;

  // Луч
  ctx.fillStyle = C.warn;
  ctx.beginPath();
  ctx.arc(cursor + 8, y + 17, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff8d7";
  ctx.beginPath();
  ctx.arc(cursor + 6, y + 15, 2.4, 0, Math.PI * 2);
  ctx.fill();
  cursor += 22;
  ctx.fillStyle = C.fg;
  ctx.fillText(`Лучи: ${beams}`, cursor, y + 23);
  cursor += 88;

  // Иконки способностей
  ctx.font = uiFont(12, "700");
  ctx.fillStyle = C.fg2;
  ctx.fillText("Способности:", cursor, y + 22);
  cursor += 92;

  for (const id of ABILITY_IDS) {
    if (!profile.abilities[id]) {
      continue;
    }

    if (id === "push") {
      drawImage(ctx, "abilityPush", "#5fc7e8", cursor, y + 6, 22, 22);
    } else {
      const ability = ABILITIES[id];
      ctx.fillStyle = "#9fe8ff";
      ctx.beginPath();
      ctx.arc(cursor + 11, y + 17, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a2a40";
      ctx.font = uiFont(11, "800");
      ctx.textAlign = "center";
      ctx.fillText(ability.symbol, cursor + 11, y + 21);
      ctx.textAlign = "left";
    }

    cursor += 26;
  }

  ctx.restore();
}

function drawPrompt(ctx, width, nearby, profile, camX) {
  if (!nearby) {
    return;
  }

  const prompt = getHubPrompt(nearby, profile);

  if (!prompt) {
    return;
  }

  const C = getUiPalette();
  const text = `E — ${prompt}`;

  ctx.save();
  ctx.font = uiFont(13, "800");
  const textWidth = ctx.measureText(text).width;
  const boxWidth = textWidth + 26;
  const boxHeight = 28;
  const centerX = (nearby.x + nearby.w / 2) * TILE - camX;
  const boxX = clamp(centerX - boxWidth / 2, 10, width - boxWidth - 10);
  const boxY = Math.max(52, nearby.y * TILE - 38);

  ctx.fillStyle = "rgba(22, 22, 44, 0.84)";
  roundedRect(ctx, boxX, boxY, boxWidth, boxHeight, 8);
  ctx.fill();
  ctx.strokeStyle = withAlpha(C.surface, 0.5);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#fff8d7";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, boxX + 13, boxY + boxHeight / 2 + 1);
  ctx.restore();
}

function drawHubWorldRoutes(ctx, profile, nowMs, reducedMotion) {
  const routes = getHubWorldRoutes();
  const dashOffset = reducedMotion ? 0 : (nowMs / 90) % 16;

  ctx.save();

  for (const route of routes) {
    const fromX = (route.from.x + route.from.w / 2) * TILE;
    const toX = (route.to.x + route.to.w / 2) * TILE;
    const fromY = route.from.y * TILE + 10;
    const toY = route.to.y * TILE + 10;
    const span = Math.abs(toX - fromX);
    const controlX = (fromX + toX) / 2;
    const controlY = Math.min(fromY, toY) - (100 + span * 0.6);
    const beamReady = profile?.worlds?.[route.fromWorldId]?.beam === true;

    ctx.strokeStyle = beamReady
      ? "rgba(255, 214, 130, 0.72)"
      : "rgba(150, 170, 210, 0.32)";
    ctx.lineWidth = beamReady ? 2.5 : 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -dashOffset;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.quadraticCurveTo(controlX, controlY, toX, toY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = beamReady
      ? "rgba(255, 224, 150, 0.9)"
      : "rgba(160, 180, 220, 0.45)";
    ctx.beginPath();
    ctx.moveTo(toX, toY + 2);
    ctx.lineTo(toX - 6, toY - 9);
    ctx.lineTo(toX + 6, toY - 9);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawHub(ctx, width, height, profile, nearby, nowMs, reducedMotion = false) {
  const kit = getBiomeKit("hub");
  const camX = clamp(
    player.x + player.w / 2 - width / 2,
    0,
    Math.max(0, state.levelWidth - width)
  );
  const camY = 0;
  const beams = countBeams(profile);

  drawBackground(ctx, kit, camX, camY, nowMs, reducedMotion);

  ctx.save();
  ctx.translate(-camX, -camY);

  drawHubWorldRoutes(ctx, profile, nowMs, reducedMotion);

  // Земля поляны
  const solidCells = collectSolidCells(state.solids);
  const isSolid = (cx, cy) => solidCells.has(`${cx},${cy}`);
  const timeMs = Date.now();

  for (const solid of state.solids) {
    const cx = Math.round(solid.x / TILE);
    const cy = Math.round(solid.y / TILE);
    const mask = getTileEdgeMask(isSolid, cx, cy);
    const variant = getTileVariant(cx, cy, 11);

    drawSolidTile(ctx, kit, solid, mask, variant, reducedMotion ? 0 : timeMs);

    if (mask.top) {
      drawSolidDecor(ctx, kit, solid, variant);
    }
  }

  drawLantern(ctx, beams, nowMs, reducedMotion);

  if (beams >= 5) {
    drawFinaleGlow(ctx, nowMs, reducedMotion);
  }

  for (const object of HUB_OBJECTS) {
    if (object.type === "portal") {
      drawPortal(ctx, object, profile, nowMs, reducedMotion);
    }
  }

  const keeper = HUB_OBJECTS.find(object => object.type === "keeper");
  const shop = HUB_OBJECTS.find(object => object.type === "shop");

  if (keeper) {
    const bob = reducedMotion ? 0 : Math.sin(nowMs / 420) * 2;

    drawImage(
      ctx,
      "keeper",
      "#4c5fa8",
      keeper.x * TILE + 10,
      keeper.y * TILE + 8 + bob,
      76,
      88
    );
  }

  if (shop) {
    drawImage(
      ctx,
      "stall",
      "#b57a45",
      shop.x * TILE,
      shop.y * TILE,
      96,
      96
    );
  }

  // Игрок: свой скин или обычный player.svg
  const customSkin = getActiveSkinCanvas();

  if (customSkin) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(customSkin, player.x, player.y, player.w, player.h);
    ctx.restore();
  } else {
    drawImage(ctx, "player", "#3aa6ff", player.x, player.y, player.w, player.h);
  }

  ctx.restore();

  // Свет и тьма
  const lanternCenter = {
    x: HUB_LANTERN.x * TILE + (HUB_LANTERN.w * TILE) / 2,
    y: HUB_LANTERN.y * TILE + HUB_LANTERN.h * TILE * 0.42
  };
  const lights = [
    {
      x: player.x + player.w / 2,
      y: player.y + player.h / 2,
      radius: 230,
      color: kit.sky.sunColor,
      strength: 1
    },
    {
      x: lanternCenter.x,
      y: lanternCenter.y,
      radius: 150 + beams * 26,
      color: "#ffd9a0",
      strength: 0.9
    }
  ];

  for (const object of HUB_OBJECTS) {
    if (object.type !== "portal") {
      continue;
    }

    const info = portalState(object, profile);

    if (info.unlocked) {
      lights.push({
        x: (object.x + object.w / 2) * TILE,
        y: (object.y + object.h * 0.6) * TILE,
        radius: 78,
        color: info.color,
        strength: 0.7
      });
    }
  }

  const screenLights = lights.slice(0, MAX_LIGHTS).map(light => ({
    ...light,
    x: light.x - camX
  }));

  drawLighting(ctx, width, height, kit, screenLights, reducedMotion);

  drawPrompt(ctx, width, nearby, profile, camX);
  drawHubHud(ctx, width, profile);

  ctx.save();
  ctx.font = uiFont(12, "600");
  ctx.fillStyle = "rgba(255, 248, 215, 0.9)";
  ctx.textAlign = "center";
  ctx.fillText(
    "← → — идти   Space — прыжок   E — действие   Esc — меню",
    width / 2,
    height - 12
  );
  ctx.restore();
}
