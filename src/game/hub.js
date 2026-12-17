// ============================================
// ХАБ «ПЕРЕКРЁСТОК»: СЦЕНА
// ============================================
// Загружает поляну в те же массивы state, что и уровень,
// и обновляет игрока без врагов, таймера и опасностей.

import { TILE } from "../core/settings.js";
import { state } from "../core/state.js";
import { loadProfile } from "../core/profile.js";
import { resetEffects, updateEffects } from "../core/effects.js";
import { createAbilityFlags } from "../data/abilities.js";
import { player, placePlayer, updatePlayer } from "./player.js";
import { resetMechanics } from "./mechanics.js";
import {
  HUB_COLS,
  HUB_MAP,
  HUB_ROWS,
  HUB_START_TILE,
  findNearestHubObject
} from "./hub-data.js";

export function loadHub() {
  state.solids = [];
  state.spikes = [];
  state.checkpoints = [];
  state.movingPlatforms = [];
  state.coins = [];
  state.enemies = [];
  state.keyItems = [];
  state.doors = [];
  state.bullets = [];
  state.exits = [];
  state.springs = [];
  state.fallingPlatforms = [];
  state.oneWayPlatforms = [];
  state.breakableBlocks = [];
  state.ladders = [];
  state.saws = [];
  state.cannons = [];
  resetMechanics();
  resetEffects();

  HUB_MAP.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === "G") {
        state.solids.push({
          x: x * TILE,
          y: y * TILE,
          w: TILE,
          h: TILE
        });
      }
    });
  });

  state.levelWidth = HUB_COLS * TILE;
  state.levelHeight = HUB_ROWS * TILE;
  state.currentBiome = "hub";
  state.profile = loadProfile();
  state.levelSource = "hub";
  state.levelComplete = false;
  state.gameFinished = false;
  state.gameOver = false;
  state.paused = false;
  state.hurtThisFrame = false;
  state.invulnerableTimer = 0;
  state.screenShake = 0;
  state.dialogue = null;
  state.shopOpen = false;
  state.shopIndex = 0;
  state.abilities = createAbilityFlags(false);
  state.bigWorld = null;
  state.tuning = null;
  state.worldMapWorldId = null;
  state.lastBigWorldReward = null;
  state.hubNearby = null;

  const startX = HUB_START_TILE.x * TILE + 4;
  const startY = HUB_START_TILE.y * TILE + TILE - player.h;

  placePlayer(startX, startY);
  state.currentCheckpoint = { x: startX, y: startY };
  state.playerStart = { x: startX, y: startY };
}

export function enterHub() {
  state.gameState = "hub";
  loadHub();
}

export function updateHub() {
  updatePlayer();
  updateEffects();

  const nearby = findNearestHubObject(player);
  let activated = null;

  if (state.interactPressed && nearby) {
    activated = nearby;
    state.interactPressed = false;
  }

  state.hubNearby = nearby;

  return { nearby, activated };
}
