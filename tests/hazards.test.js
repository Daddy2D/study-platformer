import { beforeEach, describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import { state } from "../src/core/state.js";
import { isInWind, stepWindVelocity } from "../src/game/wind.js";
import { isOnIce, stepHorizontalFriction } from "../src/game/ice.js";
import {
  stepMovingSpike,
  toggleGateGroup,
  updateMovingSpikes,
  updateTimedGates
} from "../src/game/mechanics.js";

describe("новые механики", () => {
  it("ветер поднимает и ограничивает скорость", () => {
    const winds = [{ x: 96, y: 96, w: 48, h: 48 }];
    expect(isInWind({ x: 100, y: 100, w: 40, h: 40 }, winds)).toBe(true);
    expect(isInWind({ x: 10, y: 10, w: 40, h: 40 }, winds)).toBe(false);

    let vy = 5;
    for (let i = 0; i < 40; i++) vy = stepWindVelocity(vy, SETTINGS);
    expect(vy).toBeCloseTo(SETTINGS.windMaxUp, 1);
  });

  it("лёд скользит сильнее земли", () => {
    const solids = [
      { x: 0, y: 100, w: 96, h: 48, slippery: true },
      { x: 200, y: 100, w: 96, h: 48 }
    ];
    const onIce = { x: 10, y: 60, w: 40, h: 40 };
    const onGround = { x: 210, y: 60, w: 40, h: 40 };

    expect(isOnIce(onIce, solids)).toBe(true);
    expect(isOnIce(onGround, solids)).toBe(false);
    expect(stepHorizontalFriction(4, true, SETTINGS)).toBeGreaterThan(
      stepHorizontalFriction(4, false, SETTINGS)
    );
  });
});

describe("таймерная решётка и движущиеся шипы", () => {
  beforeEach(() => {
    state.gates = [
      { x: 100, y: 100, w: 48, h: 48, group: "timed", open: false }
    ];
    state.switches = [
      { x: 20, y: 100, w: 48, h: 48, group: "timed", on: false }
    ];
    state.gateOpen = { gold: false, blue: false };
    state.timedGateTimer = 0;
    state.movingSpikes = [];
  });

  it("кнопка ? открывает ! по таймеру и закрывает по нулю", () => {
    toggleGateGroup("timed");
    expect(state.timedGateTimer).toBe(SETTINGS.timedGateDuration);
    expect(state.gates[0].open).toBe(true);
    expect(state.switches[0].on).toBe(true);

    for (let i = 0; i < SETTINGS.timedGateDuration + 2; i++) {
      updateTimedGates();
    }
    expect(state.timedGateTimer).toBe(0);
    expect(state.gates[0].open).toBe(false);
    expect(state.switches[0].on).toBe(false);
  });

  it("шипы ездят в обе стороны в пределах радиуса", () => {
    const spike = {
      x: 100,
      startX: 100,
      dir: 1,
      speed: 1.5,
      range: 96
    };
    state.movingSpikes = [spike];

    let min = 999;
    let max = -999;
    for (let i = 0; i < 200; i++) {
      updateMovingSpikes();
      min = Math.min(min, spike.x);
      max = Math.max(max, spike.x);
    }
    expect(max).toBeGreaterThan(190);
    expect(min).toBeLessThan(10);
    expect(spike.x).toBeLessThanOrEqual(196);
    expect(spike.x).toBeGreaterThanOrEqual(4);
    expect(stepMovingSpike(spike)).toBe(spike.x);
    expect(Math.abs(spike.dir)).toBe(1);
  });
});
