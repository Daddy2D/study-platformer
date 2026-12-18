// ============================================
// МЕХАНИКИ БОЛЬШОГО МИРА
// ============================================
// Node-безопасный модуль: кнопки и решётки, толкаемые блоки,
// подборы способностей и реликвий, летун, магнит монет.
// Не импортирует player.js / canvas / input — физику игрока
// вызывает игровой слой и передаёт прямоугольник игрока.

import { saveProfile } from "../core/profile.js";
import { SETTINGS } from "../core/settings.js";
import { state } from "../core/state.js";
import { playSound } from "../core/sound.js";
import {
  spawnAbilityBurst,
  spawnFloatingText,
  spawnGateBurst,
  spawnPushDust,
  spawnRelicBurst,
  spawnSwitchBurst
} from "../core/effects.js";
import { ABILITIES } from "../data/abilities.js";
import { forSolidRects, intersects, solidAt } from "./collision.js";
import { grantAbility, grantRelic } from "./big-world.js";
import { findNearbyAnchor } from "./hook.js";

function centerOf(rect) {
  return {
    x: rect.x + rect.w / 2,
    y: rect.y + rect.h / 2
  };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function overlaps(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// ---------- общий сброс ----------

export function resetMechanics() {
  state.gates = [];
  state.switches = [];
  state.gateOpen = { gold: false, blue: false };
  state.pushBlocks = [];
  state.abilityPickups = [];
  state.relics = [];
  state.movingSpikes = [];
  state.timedGateTimer = 0;
  state.torches = [];
}

// ---------- кнопки и решётки ----------

export function toggleGateGroup(group) {
  if (group === "timed") {
    state.timedGateTimer = SETTINGS.timedGateDuration || 240;

    for (const gate of state.gates) {
      if (gate.group === "timed") {
        gate.open = true;
        spawnGateBurst(gate.x + gate.w / 2, gate.y + gate.h / 2, "#ffd27f");
      }
    }

    for (const sw of state.switches) {
      if (sw.group === "timed") {
        sw.on = true;
        spawnSwitchBurst(sw.x + sw.w / 2, sw.y + sw.h / 2, "#ffd27f");
      }
    }

    playSound("gate");
    return true;
  }

  if (group !== "gold" && group !== "blue") {
    return false;
  }

  if (!state.gateOpen) {
    state.gateOpen = { gold: false, blue: false };
  }

  const open = !state.gateOpen[group];
  const color = group === "gold" ? "#f1c40f" : "#5a9de0";
  state.gateOpen[group] = open;

  for (const gate of state.gates) {
    if (gate.group === group) {
      gate.open = open;
      spawnGateBurst(gate.x + gate.w / 2, gate.y + gate.h / 2, color);
    }
  }

  for (const sw of state.switches) {
    if (sw.group === group) {
      sw.on = open;
      spawnSwitchBurst(sw.x + sw.w / 2, sw.y + sw.h / 2, color);
    }
  }

  playSound("gate");

  return open;
}

export function findNearbySwitch(playerRect) {
  const center = centerOf(playerRect);
  let best = null;
  let bestDistance = Infinity;

  for (const sw of state.switches) {
    const dist = distance(center, centerOf(sw));

    if (dist <= SETTINGS.interactRadius && dist < bestDistance) {
      best = sw;
      bestDistance = dist;
    }
  }

  return best;
}

export function findNearbyTorch(playerRect) {
  const center = centerOf(playerRect);
  let best = null;
  let bestDistance = Infinity;

  for (const torch of state.torches || []) {
    const dist = distance(center, centerOf(torch));

    if (dist <= SETTINGS.interactRadius && dist < bestDistance) {
      best = torch;
      bestDistance = dist;
    }
  }

  return best;
}

export function toggleTorch(torch) {
  if (!torch) {
    return false;
  }

  torch.lit = !torch.lit;
  return torch.lit;
}

export function handleInteract(playerRect) {
  if (!state.interactPressed) {
    return false;
  }

  if (state.abilities?.hook === true) {
    const anchor = findNearbyAnchor(
      playerRect,
      state.anchors,
      SETTINGS.hookRange
    );

    if (anchor) {
      state.hookPull = {
        x: anchor.x + anchor.w / 2,
        y: anchor.y + anchor.h / 2
      };
      state.interactPressed = false;
      playSound("hook");
      return true;
    }
  }

  const torch = findNearbyTorch(playerRect);

  if (torch) {
    const lit = toggleTorch(torch);
    spawnSwitchBurst(
      torch.x + torch.w / 2,
      torch.y + torch.h / 2,
      lit ? "#ffbe6b" : "#8a95a5"
    );
    playSound("torch");
    state.interactPressed = false;
    return true;
  }

  const sw = findNearbySwitch(playerRect);

  if (!sw) {
    return false;
  }

  toggleGateGroup(sw.group);
  state.interactPressed = false;

  return true;
}

// ---------- толкаемые блоки ----------

// Ближайшая поверхность под блоком (земля, решётка, другой блок, игрок).
function landingY(block, playerRect) {
  const bottom = block.y + block.h;
  let best = Infinity;

  const consider = rect => {
    if (!rect) {
      return;
    }

    if (block.x + block.w <= rect.x || block.x >= rect.x + rect.w) {
      return;
    }

    if (rect.y + 0.01 < bottom) {
      return;
    }

    if (rect.y < best) {
      best = rect.y;
    }
  };

  for (const solid of state.solids) {
    consider(solid);
  }

  for (const gate of state.gates) {
    if (!gate.open) {
      consider(gate);
    }
  }

  for (const other of state.pushBlocks) {
    if (other !== block) {
      consider(other);
    }
  }

  consider(playerRect);

  return best;
}

function blockRectCollides(rect, ignoreBlock) {
  for (const solid of state.solids) {
    if (overlaps(rect, solid)) {
      return true;
    }
  }

  for (const gate of state.gates) {
    if (!gate.open && overlaps(rect, gate)) {
      return true;
    }
  }

  for (const other of state.pushBlocks) {
    if (other !== ignoreBlock && overlaps(rect, other)) {
      return true;
    }
  }

  // Живой враг — преграда для камня: иначе блок въедет в него,
  // а враг при развороте телепортируется сквозь камень в игрока.
  for (const enemy of state.enemies || []) {
    if (!enemy.dead && overlaps(rect, enemy)) {
      return true;
    }
  }

  return false;
}

export function tryPushBlock(block, direction, hasPushAbility) {
  if (!hasPushAbility || (direction !== 1 && direction !== -1)) {
    return false;
  }

  const surface = landingY(block, null);

  if (surface === Infinity || surface - (block.y + block.h) > 0.01) {
    return false;
  }

  const next = {
    x: block.x + direction * SETTINGS.pushBlockSpeed,
    y: block.y,
    w: block.w,
    h: block.h
  };

  if (blockRectCollides(next, block)) {
    return false;
  }

  block.x = next.x;
  block.puffTimer = (block.puffTimer || 0) - 1;

  if (block.puffTimer <= 0) {
    block.puffTimer = 10;
    playSound("push");
    spawnPushDust(
      block.x + (direction > 0 ? 0 : block.w),
      block.y + block.h - 8
    );
  }

  return true;
}

export function updatePushBlocks(playerRect) {
  for (const block of state.pushBlocks) {
    const target = landingY(block, playerRect);
    const bottom = block.y + block.h;

    if (target !== Infinity && target - bottom <= 0.01) {
      block.y = target - block.h;
      block.vy = 0;
      block.onGround = true;
      continue;
    }

    block.onGround = false;
    block.vy += SETTINGS.pushBlockGravity;

    const nextY = block.y + block.vy;

    if (target !== Infinity && nextY + block.h >= target) {
      block.y = target - block.h;
      block.vy = 0;
      block.onGround = true;
    } else {
      block.y = nextY;
    }
  }
}

export function updateTimedGates() {
  for (const gate of state.gates) {
    if (gate.group === "timed" && state.timedGateTimer > 0) {
      gate.open = true;
    }
  }

  if (state.timedGateTimer <= 0) {
    for (const gate of state.gates) {
      if (gate.group === "timed" && gate.open) {
        gate.open = false;
      }
    }
    for (const sw of state.switches) {
      if (sw.group === "timed" && sw.on) {
        sw.on = false;
      }
    }
    return;
  }

  state.timedGateTimer -= 1;
}

export function stepMovingSpike(spike) {
  spike.x += spike.dir * spike.speed;

  if (spike.x > spike.startX + spike.range) {
    spike.x = spike.startX + spike.range;
    spike.dir = -1;
  } else if (spike.x < spike.startX - spike.range) {
    spike.x = spike.startX - spike.range;
    spike.dir = 1;
  }

  return spike.x;
}

export function updateMovingSpikes() {
  for (const spike of state.movingSpikes || []) {
    stepMovingSpike(spike);
  }
}

export function resetMechanicsOnRespawn() {
  for (const block of state.pushBlocks) {
    block.x = block.startX;
    block.y = block.startY;
    block.vy = 0;
    block.onGround = false;
  }

  for (const gate of state.gates) {
    gate.open = false;
  }

  for (const sw of state.switches) {
    sw.on = false;
  }

  for (const torch of state.torches || []) {
    torch.lit = false;
  }

  state.gateOpen = { gold: false, blue: false };
  state.timedGateTimer = 0;
}

// ---------- кристаллы способностей, реликвии, летун ----------

export function updateFlyingEnemy(enemy) {
  enemy.phase += SETTINGS.flyingEnemyPhaseStep;
  enemy.x = enemy.baseX + Math.sin(enemy.phase) * SETTINGS.flyingEnemyRange;
  enemy.y = enemy.baseY + Math.sin(enemy.phase * 2) * SETTINGS.flyingEnemyBob;
}

// Прыгун "%": ходит по платформе, разворачивается у стен и краёв,
// а по таймеру прыгает в сторону игрока.
export function updateJumperEnemy(enemy, playerRect) {
  if (!enemy || enemy.dead) {
    return;
  }

  enemy.vy += SETTINGS.gravity;

  let hitWall = false;
  const moveDir = enemy.dir;
  enemy.x += enemy.dir * enemy.speed;

  forSolidRects(solid => {
    if (!intersects(enemy, solid)) {
      return;
    }

    if (moveDir > 0) {
      enemy.x = solid.x - enemy.w;
    } else if (moveDir < 0) {
      enemy.x = solid.x + solid.w;
    }

    if (!hitWall) {
      enemy.dir *= -1;
      hitWall = true;
    }
  });

  enemy.y += enemy.vy;
  enemy.onGround = false;

  forSolidRects(solid => {
    if (!intersects(enemy, solid)) {
      return;
    }

    if (enemy.vy > 0) {
      enemy.y = solid.y - enemy.h;
      enemy.vy = 0;
      enemy.onGround = true;
    } else if (enemy.vy < 0) {
      enemy.y = solid.y + solid.h;
      enemy.vy = 0;
    }
  });

  if (!hitWall && enemy.onGround) {
    const frontX = enemy.dir > 0 ? enemy.x + enemy.w + 4 : enemy.x - 4;
    const footY = enemy.y + enemy.h + 4;

    if (!solidAt(frontX, footY)) {
      enemy.dir *= -1;
    }
  }

  if (enemy.jumpTimer > 0) {
    enemy.jumpTimer -= 1;
  }

  if (enemy.onGround && enemy.jumpTimer <= 0 && playerRect) {
    const dx =
      playerRect.x + playerRect.w / 2 - (enemy.x + enemy.w / 2);
    const dy =
      playerRect.y + playerRect.h / 2 - (enemy.y + enemy.h / 2);

    if (
      Math.abs(dx) <= SETTINGS.jumperRangeX &&
      Math.abs(dy) <= SETTINGS.jumperRangeY
    ) {
      enemy.dir = dx >= 0 ? 1 : -1;
      enemy.vy = SETTINGS.jumperJumpForce;
      enemy.onGround = false;
      enemy.jumpTimer = SETTINGS.jumperCooldown;
    }
  }
}

export function updateAbilityPickups(playerRect) {
  const events = [];

  for (const pickup of state.abilityPickups) {
    if (pickup.taken || !overlaps(playerRect, pickup)) {
      continue;
    }

    pickup.taken = true;

    const ability = pickup.ability;

    if (ability) {
      if (!state.abilities) {
        state.abilities = {};
      }

      state.abilities[ability] = true;

      if (state.bigWorld && state.profile) {
        const result = grantAbility(state.profile, ability);

        if (result.gained) {
          state.profile = result.profile;
          saveProfile(state.profile);
        }
      }

      const name = ABILITIES[ability]?.name || "Способность";
      spawnAbilityBurst(pickup.x + pickup.w / 2, pickup.y + pickup.h / 2);
      playSound("ability");
      spawnFloatingText(
        pickup.x + pickup.w / 2,
        pickup.y,
        `${name}!`,
        "#9fe8ff"
      );
      events.push({
        type: "ability",
        ability,
        name,
        x: pickup.x + pickup.w / 2,
        y: pickup.y + pickup.h / 2
      });
    }
  }

  return events;
}

export function updateRelics(playerRect) {
  const events = [];

  for (const relic of state.relics) {
    if (relic.taken || !overlaps(playerRect, relic)) {
      continue;
    }

    relic.taken = true;

    if (state.bigWorld && state.profile) {
      const result = grantRelic(state.profile, state.bigWorld.worldId);

      if (result.gained) {
        state.profile = result.profile;
        saveProfile(state.profile);
      }
    }

    spawnRelicBurst(relic.x + relic.w / 2, relic.y + relic.h / 2);
    playSound("relic");
    spawnFloatingText(relic.x + relic.w / 2, relic.y, "Реликвия!", "#ffd75e");
    events.push({ type: "relic" });
  }

  return events;
}

// Магнит: монеты в радиусе тянутся к центру, не перелетая его.
export function pullCoins(coins, center, radius, step) {
  if (!(radius > 0) || !(step > 0)) {
    return;
  }

  for (const coin of coins) {
    if (coin.taken) {
      continue;
    }

    const coinX = coin.x + coin.w / 2;
    const coinY = coin.y + coin.h / 2;
    const dx = center.x - coinX;
    const dy = center.y - coinY;
    const dist = Math.hypot(dx, dy);

    if (dist > radius || dist <= 0.01) {
      continue;
    }

    const move = Math.min(step, dist);

    coin.x += (dx / dist) * move;
    coin.y += (dy / dist) * move;
  }
}
