// ============================================
// ПРАВИЛА БОЛЬШОГО МИРА
// ============================================
// Чистые функции: лучи, доступность миров и уровней, награды,
// способности, реликвии и разговоры со Смотрителем.
// Входной профиль не мутируется — возвращается копия.

import { ABILITY_IDS } from "../data/abilities.js";
import { SHOP_UPGRADES, UPGRADE_BY_ID } from "../data/shop.js";
import { cloneProfile, createEmptyProfile } from "../core/profile.js";
import { SETTINGS } from "../core/settings.js";
import { state } from "../core/state.js";
import {
  KEEPER_LINES,
  findWorld,
  getMainLevels,
  getWorldLevel
} from "../data/worlds.js";

export const STAR_BONUS = 5;
export const SECRET_CLEAR_BONUS = 25;
export const MAX_LIVES = 5;

function ensureWorld(profile, worldId) {
  if (!profile.worlds) {
    profile.worlds = {};
  }

  if (!profile.worlds[worldId]) {
    profile.worlds[worldId] = {
      levels: {},
      relic: false,
      secretCleared: false,
      beam: false
    };
  }

  return profile.worlds[worldId];
}

export function countBeams(profile) {
  return Object.entries(profile?.worlds || {}).filter(
    ([worldId, world]) => world && world.beam && findWorld(worldId)
  ).length;
}

export function getWorldRequirementIds(world) {
  if (!world || !Array.isArray(world.requires)) {
    return [];
  }

  return world.requires.filter(id => Boolean(findWorld(id)));
}

export function getWorldRequirementNames(world) {
  return getWorldRequirementIds(world).map(id => `«${findWorld(id).name}»`);
}

export function describeWorldRequirement(world) {
  const ids = getWorldRequirementIds(world);

  if (ids.length === 0) {
    return "";
  }

  const names = getWorldRequirementNames(world);

  if (ids.length === 1) {
    return `нужен луч мира ${names[0]}`;
  }

  return `нужны лучи миров: ${names.join(" и ")}`;
}

export function isWorldUnlocked(profile, world) {
  if (!world || !world.ready) {
    return false;
  }

  return getWorldRequirementIds(world).every(
    id => profile?.worlds?.[id]?.beam === true
  );
}

export function isLevelUnlocked(profile, worldId, levelId) {
  const world = findWorld(worldId);
  const level = getWorldLevel(worldId, levelId);

  if (!world || !level || !isWorldUnlocked(profile, world)) {
    return false;
  }

  if (level.kind === "secret") {
    return Boolean(profile?.worlds?.[worldId]?.relic);
  }

  const mains = getMainLevels(worldId);
  const index = mains.findIndex(item => item.id === levelId);

  if (index <= 0) {
    return index === 0;
  }

  const previous = mains[index - 1];

  return Boolean(profile?.worlds?.[worldId]?.levels?.[previous.id]?.cleared);
}

export function grantAbility(profile, abilityId) {
  const next = cloneProfile(profile);

  if (!ABILITY_IDS.includes(abilityId)) {
    return { profile: next, gained: false };
  }

  if (next.abilities[abilityId] === true) {
    return { profile: next, gained: false };
  }

  next.abilities[abilityId] = true;

  return { profile: next, gained: true };
}

export function grantRelic(profile, worldId) {
  const next = cloneProfile(profile);
  const world = findWorld(worldId);

  if (!world) {
    return { profile: next, gained: false };
  }

  if (next.worlds?.[worldId]?.relic) {
    return { profile: next, gained: false };
  }

  ensureWorld(next, worldId).relic = true;

  return { profile: next, gained: true };
}

export function applyLevelResult(profile, worldId, levelId, run) {
  const world = findWorld(worldId);
  const level = getWorldLevel(worldId, levelId);
  const next = cloneProfile(profile);
  const gains = {
    bankCoins: 0,
    starsGained: 0,
    firstClear: false,
    abilityGained: null,
    beamGained: false,
    secretBonus: 0
  };

  if (!world || !level) {
    return { profile: next, gains };
  }

  const worldProgress = ensureWorld(next, worldId);
  const previous = worldProgress.levels[levelId] || {
    cleared: false,
    stars: 0,
    bestCoins: 0
  };

  const firstClear = !previous.cleared;
  const coins = Math.max(0, Math.trunc(Number(run?.coins) || 0));
  const stars = Math.max(0, Math.min(3, Math.trunc(Number(run?.stars) || 0)));
  const starsGained = Math.max(0, stars - previous.stars);
  const coinsGained = Math.max(0, coins - previous.bestCoins);
  const secretBonus =
    level.kind === "secret" && firstClear ? SECRET_CLEAR_BONUS : 0;
  const bankCoins =
    coinsGained + STAR_BONUS * starsGained + secretBonus;

  worldProgress.levels[levelId] = {
    cleared: true,
    stars: Math.max(previous.stars, stars),
    bestCoins: Math.max(previous.bestCoins, coins)
  };

  if (level.kind === "secret") {
    worldProgress.secretCleared = true;
  }

  next.bank = Math.max(0, Math.trunc(Number(next.bank) || 0)) + bankCoins;

  let abilityGained = null;

  if (
    level.grantsAbility &&
    ABILITY_IDS.includes(level.grantsAbility) &&
    next.abilities[level.grantsAbility] !== true
  ) {
    next.abilities[level.grantsAbility] = true;
    abilityGained = level.grantsAbility;
  }

  let beamGained = false;

  if (
    !worldProgress.beam &&
    getMainLevels(worldId).every(
      item => worldProgress.levels[item.id]?.cleared === true
    )
  ) {
    worldProgress.beam = true;
    beamGained = true;
  }

  return {
    profile: next,
    gains: {
      bankCoins,
      starsGained,
      firstClear,
      abilityGained,
      beamGained,
      secretBonus
    }
  };
}

export function talkToKeeper(profile) {
  const next = cloneProfile(profile);
  const beams = countBeams(profile);
  let line;

  if (beams === 0) {
    line = { id: "intro", stage: 0, text: KEEPER_LINES.intro };
  } else if (beams < 4) {
    line = { id: "forestDone", stage: 1, text: KEEPER_LINES.forestDone };
  } else if (beams === 4) {
    line = { id: "castleOpen", stage: 2, text: KEEPER_LINES.castleOpen };
  } else {
    line = { id: "finale", stage: 3, text: KEEPER_LINES.finale };
  }

  if (!next.story) {
    next.story = createEmptyProfile().story;
  }

  if (!Array.isArray(next.story.seen)) {
    next.story.seen = [];
  }

  if (!next.story.seen.includes(line.id)) {
    next.story.seen.push(line.id);
  }

  next.story.keeperStage = Math.max(next.story.keeperStage || 0, line.stage);

  return { profile: next, line };
}

export function isUpgradeUnlocked(profile, upgrade) {
  if (!upgrade || !upgrade.requires) {
    return true;
  }

  return profile?.unlocks?.[upgrade.requires] === true;
}

export function unlockShopFeature(profile, feature) {
  const next = cloneProfile(profile);

  if (!next.unlocks || typeof next.unlocks !== "object") {
    next.unlocks = {};
  }

  if (next.unlocks[feature] === true) {
    return { profile: next, gained: false };
  }

  next.unlocks[feature] = true;
  return { profile: next, gained: true };
}

export function buyUpgrade(profile, upgradeId) {
  const upgrade = UPGRADE_BY_ID[upgradeId];
  const next = cloneProfile(profile);

  if (!upgrade) {
    return { profile: next, ok: false, reason: "unknown" };
  }

  if (!isUpgradeUnlocked(profile, upgrade)) {
    return { profile: next, ok: false, reason: "locked" };
  }

  const level = Math.max(0, Math.trunc(Number(next.upgrades?.[upgradeId]) || 0));

  if (level >= upgrade.maxLevel) {
    return { profile: next, ok: false, reason: "max" };
  }

  const cost = upgrade.costs[level];
  const bank = Math.max(0, Math.trunc(Number(next.bank) || 0));

  if (bank < cost) {
    return { profile: next, ok: false, reason: "money" };
  }

  if (!next.upgrades) {
    next.upgrades = {};
  }

  next.upgrades[upgradeId] = level + 1;
  next.bank = bank - cost;

  return { profile: next, ok: true, reason: null };
}

export function getBigWorldTuning(profile) {
  const upgrades = profile?.upgrades || {};
  const levelOf = id => Math.max(0, Math.trunc(Number(upgrades[id]) || 0));

  return {
    extraLives: levelOf("hearts") * (UPGRADE_BY_ID.hearts?.perLevel ?? 1),
    speedMultiplier:
      1 + (UPGRADE_BY_ID.boots?.perLevel ?? 0.04) * levelOf("boots"),
    jumpMultiplier:
      1 + (UPGRADE_BY_ID.spring?.perLevel ?? 0.03) * levelOf("spring"),
    magnetRadius: (UPGRADE_BY_ID.magnet?.perLevel ?? 24) * levelOf("magnet"),
    lightMultiplier:
      1 + (UPGRADE_BY_ID.lantern?.perLevel ?? 0.3) * levelOf("lantern")
  };
}

export function getShopView(profile) {
  const bank = Math.max(0, Math.trunc(Number(profile?.bank) || 0));

  return SHOP_UPGRADES.map(upgrade => {
    const rawLevel = Math.trunc(Number(profile?.upgrades?.[upgrade.id]) || 0);
    const level = Math.max(0, Math.min(upgrade.maxLevel, rawLevel));
    const isMax = level >= upgrade.maxLevel;
    const cost = isMax ? null : upgrade.costs[level];
    const unlocked = isUpgradeUnlocked(profile, upgrade);
    const shortfall =
      unlocked && !isMax ? Math.max(0, cost - bank) : 0;

    return {
      id: upgrade.id,
      name: upgrade.name,
      description: upgrade.description,
      level,
      maxLevel: upgrade.maxLevel,
      cost,
      isMax,
      locked: !unlocked,
      unlockHint: unlocked ? "" : upgrade.lockedHint || "",
      shortfall,
      canBuy: unlocked && !isMax && shortfall === 0
    };
  });
}

export function getWorldMapView(profile, worldId) {
  const world = findWorld(worldId);

  if (!world) {
    return null;
  }

  const levels = [...world.levels]
    .sort((a, b) => a.order - b.order)
    .map(level => {
      const progress = profile?.worlds?.[worldId]?.levels?.[level.id];

      return {
        id: level.id,
        name: level.name,
        note: level.note,
        kind: level.kind,
        order: level.order,
        unlocked: isLevelUnlocked(profile, worldId, level.id),
        cleared: Boolean(progress?.cleared),
        stars: Math.max(0, Math.min(3, Math.trunc(Number(progress?.stars) || 0)))
      };
    });

  const clearedMain = levels.filter(
    level => level.kind === "main" && level.cleared
  ).length;
  const totalStars = levels.reduce((sum, level) => sum + level.stars, 0);

  return {
    world: {
      id: world.id,
      name: world.name,
      tagline: world.tagline,
      biome: world.biome
    },
    subtitle: `Пройдено ${clearedMain} из ${getMainLevels(worldId).length} · ★ ${totalStars}`,
    levels
  };
}

export function applyBigWorldTuning(profile) {
  const tuning = getBigWorldTuning(profile);

  SETTINGS.playerMaxSpeed *= tuning.speedMultiplier;
  SETTINGS.playerAccel *= tuning.speedMultiplier;
  SETTINGS.jumpForce *= tuning.jumpMultiplier;
  state.maxLives = Math.min(SETTINGS.startLives + tuning.extraLives, MAX_LIVES);
  state.lives = state.maxLives;
  state.tuning = tuning;

  return tuning;
}
