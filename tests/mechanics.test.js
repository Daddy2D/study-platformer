import { beforeEach, describe, expect, it } from "vitest";
import { state } from "../src/core/state.js";
import {
  findNearbySwitch,
  handleInteract,
  resetMechanics,
  toggleGateGroup
} from "../src/game/mechanics.js";

const PLAYER = { x: 100, y: 100, w: 40, h: 40 };

beforeEach(() => {
  state.gates = [
    { x: 200, y: 0, w: 48, h: 48, group: "gold", open: false },
    { x: 300, y: 0, w: 48, h: 48, group: "blue", open: false }
  ];
  state.switches = [
    { x: 150, y: 80, w: 48, h: 48, group: "gold", on: false },
    { x: 260, y: 80, w: 48, h: 48, group: "blue", on: false }
  ];
  state.gateOpen = { gold: false, blue: false };
  state.pushBlocks = [{ x: 1, y: 1, w: 48, h: 48 }];
  state.abilityPickups = [{ x: 2, y: 2, w: 48, h: 48 }];
  state.relics = [{ x: 3, y: 3, w: 48, h: 48 }];
  state.interactPressed = false;
});

describe("кнопки и решётки", () => {
  it("переключает только свою группу", () => {
    expect(toggleGateGroup("gold")).toBe(true);
    expect(state.gateOpen).toEqual({ gold: true, blue: false });
    expect(state.gates[0].open).toBe(true);
    expect(state.gates[1].open).toBe(false);
    expect(state.switches[0].on).toBe(true);
    expect(state.switches[1].on).toBe(false);

    expect(toggleGateGroup("gold")).toBe(false);
    expect(state.gateOpen.gold).toBe(false);
    expect(state.gates[0].open).toBe(false);
    expect(state.switches[0].on).toBe(false);

    expect(toggleGateGroup("nope")).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });

  it("находит ближайшую кнопку в радиусе", () => {
    const found = findNearbySwitch(PLAYER);

    expect(found).toBe(state.switches[0]);
    expect(findNearbySwitch({ x: 900, y: 900, w: 40, h: 40 })).toBeNull();

    state.switches.push({ x: 110, y: 100, w: 48, h: 48, group: "blue", on: false });
    expect(findNearbySwitch(PLAYER).group).toBe("blue");
  });

  it("действие E переключает группу и тратит нажатие", () => {
    state.interactPressed = true;

    expect(handleInteract(PLAYER)).toBe(true);
    expect(state.interactPressed).toBe(false);
    expect(state.gateOpen.gold).toBe(true);
  });

  it("без кнопки рядом ничего не переключает", () => {
    state.interactPressed = true;
    const far = { x: 900, y: 900, w: 40, h: 40 };

    expect(handleInteract(far)).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });

    state.interactPressed = false;
    expect(handleInteract(PLAYER)).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });

  it("resetMechanics очищает массивы и сбрасывает группы", () => {
    state.gateOpen.gold = true;
    resetMechanics();

    expect(state.gates).toEqual([]);
    expect(state.switches).toEqual([]);
    expect(state.pushBlocks).toEqual([]);
    expect(state.abilityPickups).toEqual([]);
    expect(state.relics).toEqual([]);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });
});
