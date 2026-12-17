// ============================================
// МЕХАНИКИ БОЛЬШОГО МИРА
// ============================================
// Node-безопасный модуль: кнопки и решётки, толкаемые блоки,
// подборы способностей и реликвий, летун, магнит монет.
// Не импортирует player.js / canvas / input — физику игрока
// вызывает игровой слой и передаёт прямоугольник игрока.

import { SETTINGS } from "../core/settings.js";
import { state } from "../core/state.js";
import { playSound } from "../core/sound.js";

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
}

// ---------- кнопки и решётки ----------

export function toggleGateGroup(group) {
  if (group !== "gold" && group !== "blue") {
    return false;
  }

  if (!state.gateOpen) {
    state.gateOpen = { gold: false, blue: false };
  }

  const open = !state.gateOpen[group];
  state.gateOpen[group] = open;

  for (const gate of state.gates) {
    if (gate.group === group) {
      gate.open = open;
    }
  }

  for (const sw of state.switches) {
    if (sw.group === group) {
      sw.on = open;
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

export function handleInteract(playerRect) {
  if (!state.interactPressed) {
    return false;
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

  state.gateOpen = { gold: false, blue: false };
}
