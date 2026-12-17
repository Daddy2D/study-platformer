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
