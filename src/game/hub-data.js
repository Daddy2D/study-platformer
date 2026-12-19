// ============================================
// ДАННЫЕ ХАБА «ПЕРЕКРЁСТОК»
// ============================================
// Карта поляны, объекты и правила взаимодействия. Node-безопасно.

import { SETTINGS, TILE } from "../core/settings.js";
import { CLASSIC_WORLD, KEEPER_LINES, WORLDS } from "../data/worlds.js";
import {
  describeWorldRequirement,
  isWorldUnlocked
} from "./big-world.js";

export const HUB_COLS = 30;
export const HUB_ROWS = 11;

const EMPTY_ROW = ".".repeat(HUB_COLS);

export const HUB_MAP = [
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  EMPTY_ROW,
  "G".repeat(HUB_COLS),
  "G".repeat(HUB_COLS)
];

export const HUB_START_TILE = { x: 1, y: 8 };

export const HUB_LANTERN = { x: 28, y: 6, w: 2, h: 3 };

export const HUB_OBJECTS = [
  { id: "portal-classic", type: "portal", worldId: "classic", x: 3, y: 7, w: 2, h: 2 },
  { id: "portal-forest", type: "portal", worldId: "forest", x: 6, y: 7, w: 2, h: 2 },
  { id: "portal-caves", type: "portal", worldId: "caves", x: 9, y: 7, w: 2, h: 2 },
  { id: "portal-snow", type: "portal", worldId: "snow", x: 12, y: 7, w: 2, h: 2 },
  { id: "portal-sky", type: "portal", worldId: "sky", x: 15, y: 7, w: 2, h: 2 },
  { id: "portal-castle", type: "portal", worldId: "castle", x: 18, y: 7, w: 2, h: 2 },
  { id: "portal-storm", type: "portal", worldId: "storm", x: 21, y: 7, w: 2, h: 2 },
  { id: "keeper", type: "keeper", x: 24, y: 7, w: 2, h: 2 },
  { id: "shop", type: "shop", x: 26, y: 7, w: 2, h: 2 }
];

function findWorld(worldId, worlds) {
  return worlds.find(world => world.id === worldId) || null;
}

export function getHubWorldRoutes(objects = HUB_OBJECTS, worlds = WORLDS) {
  const portalsByWorld = new Map();

  for (const object of objects) {
    if (object.type === "portal" && object.worldId) {
      portalsByWorld.set(object.worldId, object);
    }
  }

  const routes = [];

  for (const world of worlds) {
    const requires = Array.isArray(world.requires) ? world.requires : [];
    const to = portalsByWorld.get(world.id);

    if (!to) {
      continue;
    }

    for (const fromWorldId of requires) {
      const from = portalsByWorld.get(fromWorldId);

      if (from) {
        routes.push({
          fromWorldId,
          toWorldId: world.id,
          from,
          to
        });
      }
    }
  }

  return routes;
}

export function findNearestHubObject(playerRect, objects = HUB_OBJECTS) {
  const centerX = playerRect.x + playerRect.w / 2;
  const centerY = playerRect.y + playerRect.h / 2;
  let best = null;
  let bestDistance = Infinity;

  for (const object of objects) {
    const objectX = (object.x + object.w / 2) * TILE;
    const objectY = (object.y + object.h / 2) * TILE;
    const dist = Math.hypot(objectX - centerX, objectY - centerY);

    if (dist <= SETTINGS.interactRadius && dist < bestDistance) {
      best = object;
      bestDistance = dist;
    }
  }

  return best;
}

export function getHubPrompt(object, profile, worlds = WORLDS) {
  if (!object) {
    return "";
  }

  if (object.type === "keeper") {
    return "Поговорить со Смотрителем";
  }

  if (object.type === "shop") {
    return "Лавка Смотрителя";
  }

  if (object.type !== "portal") {
    return "";
  }

  if (object.worldId === CLASSIC_WORLD.id) {
    return "Классика: 8 уровней";
  }

  const world = findWorld(object.worldId, worlds);

  if (!world) {
    return "";
  }

  if (!world.ready) {
    return `«${world.name}»: мир ещё спит`;
  }

  if (!isWorldUnlocked(profile, world)) {
    return `«${world.name}»: ${describeWorldRequirement(world)}`;
  }

  return `Войти: «${world.name}»`;
}

export function activateHubObject(object, profile, worlds = WORLDS) {
  if (!object) {
    return null;
  }

  if (object.type === "keeper") {
    return { kind: "keeper" };
  }

  if (object.type === "shop") {
    return { kind: "shop" };
  }

  if (object.type !== "portal") {
    return null;
  }

  if (object.worldId === CLASSIC_WORLD.id) {
    return { kind: "classic" };
  }

  const world = findWorld(object.worldId, worlds);

  if (!world) {
    return null;
  }

  if (!world.ready) {
    return {
      kind: "message",
      speaker: "Смотритель",
      lines: [KEEPER_LINES.sleeping]
    };
  }

  if (!isWorldUnlocked(profile, world)) {
    const requirement = describeWorldRequirement(world);
    const line =
      requirement.charAt(0).toUpperCase() + requirement.slice(1) + ".";

    return {
      kind: "message",
      speaker: "Смотритель",
      lines: [line]
    };
  }

  return { kind: "world", worldId: world.id };
}
