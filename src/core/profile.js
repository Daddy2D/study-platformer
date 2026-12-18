// ============================================
// ПРОФИЛЬ БОЛЬШОГО МИРА
// ============================================
// Копилка, способности, апгрейды, прогресс миров и сюжет.
// Хранится отдельно от старого progress и customResults, чтобы
// классика, паки и свои уровни жили по-прежнему.

import { ABILITY_IDS } from "../data/abilities.js";
import { readStorage, writeStorage } from "./storage.js";
import { UPGRADE_BY_ID, UPGRADE_IDS } from "../data/shop.js";
import { findWorld, getWorldLevel } from "../data/worlds.js";

export const PROFILE_KEY = "platformer.profile.v1";

function toInt(value, fallback = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.trunc(number);
}

function clampInt(value, min, max) {
  return Math.max(min, Math.min(max, toInt(value, min)));
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function defaultAbilities() {
  return Object.fromEntries(ABILITY_IDS.map(id => [id, false]));
}

function defaultUpgrades() {
  return Object.fromEntries(UPGRADE_IDS.map(id => [id, 0]));
}

function sanitizeWorlds(rawWorlds) {
  const worlds = {};

  if (!isPlainObject(rawWorlds)) {
    return worlds;
  }

  for (const [worldId, rawWorld] of Object.entries(rawWorlds)) {
    if (!findWorld(worldId) || !isPlainObject(rawWorld)) {
      continue;
    }

    const levels = {};

    if (isPlainObject(rawWorld.levels)) {
      for (const [levelId, rawLevel] of Object.entries(rawWorld.levels)) {
        if (!getWorldLevel(worldId, levelId) || !isPlainObject(rawLevel)) {
          continue;
        }

        levels[levelId] = {
          cleared: Boolean(rawLevel.cleared),
          stars: clampInt(rawLevel.stars, 0, 3),
          bestCoins: Math.max(0, toInt(rawLevel.bestCoins, 0))
        };
      }
    }

    worlds[worldId] = {
      levels,
      relic: Boolean(rawWorld.relic),
      secretCleared: Boolean(rawWorld.secretCleared),
      beam: Boolean(rawWorld.beam)
    };
  }

  return worlds;
}

function sanitizeStory(rawStory) {
  const story = isPlainObject(rawStory) ? rawStory : {};
  const seen = [];

  if (Array.isArray(story.seen)) {
    for (const item of story.seen) {
      if (typeof item === "string" && item && !seen.includes(item)) {
        seen.push(item);
      }
    }
  }

  return {
    keeperStage: Math.max(0, toInt(story.keeperStage, 0)),
    seen
  };
}

export function createEmptyProfile() {
  return {
    version: 1,
    bank: 0,
    abilities: defaultAbilities(),
    upgrades: defaultUpgrades(),
    unlocks: { darkLevel: false },
    worlds: {},
    story: { keeperStage: 0, seen: [] }
  };
}

export function sanitizeProfile(raw) {
  if (!isPlainObject(raw)) {
    return createEmptyProfile();
  }

  const abilities = {};

  for (const id of ABILITY_IDS) {
    abilities[id] = isPlainObject(raw.abilities) && raw.abilities[id] === true;
  }

  const upgrades = {};

  for (const id of UPGRADE_IDS) {
    const maxLevel = UPGRADE_BY_ID[id]?.maxLevel ?? 0;

    upgrades[id] = clampInt(
      isPlainObject(raw.upgrades) ? raw.upgrades[id] : 0,
      0,
      maxLevel
    );
  }

  const rawUnlocks = isPlainObject(raw.unlocks) ? raw.unlocks : {};

  return {
    version: 1,
    bank: Math.max(0, toInt(raw.bank, 0)),
    abilities,
    upgrades,
    unlocks: { darkLevel: rawUnlocks.darkLevel === true },
    worlds: sanitizeWorlds(raw.worlds),
    story: sanitizeStory(raw.story)
  };
}

export function loadProfile() {
  const raw = readStorage(PROFILE_KEY, null);

  if (!raw) {
    return createEmptyProfile();
  }

  return sanitizeProfile(raw);
}

export function saveProfile(profile) {
  return writeStorage(PROFILE_KEY, sanitizeProfile(profile));
}

export function cloneProfile(profile) {
  return JSON.parse(JSON.stringify(profile));
}
