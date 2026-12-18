// Короткая пауза-праздник, когда игрок получает способность.
import { state } from "../core/state.js";

export const ABILITY_CELEBRATION_FRAMES = 80;

export function startAbilityCelebration(ability) {
  state.abilityCelebration = {
    ability,
    timer: ABILITY_CELEBRATION_FRAMES,
    duration: ABILITY_CELEBRATION_FRAMES
  };

  return state.abilityCelebration;
}

export function stepAbilityCelebration() {
  if (!state.abilityCelebration) {
    return false;
  }

  state.abilityCelebration.timer -= 1;

  if (state.abilityCelebration.timer <= 0) {
    state.abilityCelebration = null;
    return false;
  }

  return true;
}
