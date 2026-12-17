import { beforeEach, describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import { state } from "../src/core/state.js";
import { createAbilityFlags } from "../src/data/abilities.js";
import { findNearbyAnchor, stepHookPull } from "../src/game/hook.js";
import { handleInteract } from "../src/game/mechanics.js";

const PLAYER = { x: 100, y: 100, w: 40, h: 40 };

beforeEach(() => {
  state.gates = [];
  state.switches = [];
  state.gateOpen = { gold: false, blue: false };
  state.pushBlocks = [];
  state.abilityPickups = [];
  state.relics = [];
  state.interactPressed = false;
  state.abilities = createAbilityFlags(true);
  state.anchors = [{ x: 260, y: 80, w: 48, h: 48 }];
  state.hookPull = null;
});

describe("крюк и якоря", () => {
  it("находит ближайший якорь в радиусе крюка", () => {
    expect(findNearbyAnchor(PLAYER, state.anchors, SETTINGS.hookRange)).toBe(
      state.anchors[0]
    );
    expect(findNearbyAnchor(PLAYER, state.anchors, 100)).toBeNull();
    expect(findNearbyAnchor(PLAYER, [], SETTINGS.hookRange)).toBeNull();
  });

  it("шаг подтягивания двигает к якорю и прибывает", () => {
    const far = { x: 300, y: 100, w: 40, h: 40 };
    const step = stepHookPull(far, { x: 156, y: 120 }, 14);

    expect(step.arrived).toBe(false);
    expect(step.x).toBe(286);
    expect(step.y).toBe(100);

    const near = stepHookPull(far, { x: 317, y: 120 }, 14);
    expect(near.arrived).toBe(true);
    expect(near.x).toBe(297);
    expect(near.y).toBe(100);
  });

  it("E с крюком цепляет якорь, без крюка — нет", () => {
    state.interactPressed = true;
    expect(handleInteract(PLAYER)).toBe(true);
    expect(state.hookPull).toEqual({ x: 284, y: 104 });
    expect(state.interactPressed).toBe(false);

    state.hookPull = null;
    state.abilities = createAbilityFlags(false);
    state.interactPressed = true;
    expect(handleInteract(PLAYER)).toBe(false);
    expect(state.hookPull).toBeNull();
  });
});
