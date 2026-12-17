import { describe, expect, it } from "vitest";
import { getBossPhaseStats, resolveBossPhase } from "../src/game/boss-phase.js";

const king = {
  phase: 1,
  maxPhase: 3,
  phase2At: 4,
  phase3At: 2,
  speedPhase1: 1.2,
  speedPhase2: 1.8,
  speedPhase3: 2.1,
  jumpCooldown1: 80,
  jumpCooldown2: 60,
  jumpCooldown3: 40,
  shootCooldown1: 70,
  shootCooldown2: 50,
  shootCooldown3: 35,
  bulletCount1: 1,
  bulletCount2: 3,
  bulletCount3: 4,
  bulletSpread1: 0,
  bulletSpread2: 0.2,
  bulletSpread3: 0.3,
  bulletSpeed1: 3,
  bulletSpeed2: 3.4,
  bulletSpeed3: 3.7
};

describe("фазы финального босса", () => {
  it("король проходит три фазы по остатку HP", () => {
    expect(resolveBossPhase({ ...king, phase: 1 }, 5)).toBe(1);
    expect(resolveBossPhase({ ...king, phase: 1 }, 4)).toBe(2);
    expect(resolveBossPhase({ ...king, phase: 2 }, 3)).toBe(2);
    expect(resolveBossPhase({ ...king, phase: 2 }, 2)).toBe(3);
    expect(resolveBossPhase({ ...king, phase: 3 }, 1)).toBe(3);
  });

  it("обычный босс остаётся двухфазным", () => {
    const normal = { phase: 1, maxPhase: 2, phase2At: 1, phase3At: null };

    expect(resolveBossPhase(normal, 1)).toBe(2);
    expect(resolveBossPhase({ ...normal, phase: 2 }, 0)).toBe(2);
  });

  it("параметры фазы 3 отличаются от фазы 2", () => {
    expect(getBossPhaseStats({ ...king, phase: 1 }).bulletCount).toBe(1);
    expect(getBossPhaseStats({ ...king, phase: 2 }).bulletCount).toBe(3);
    expect(getBossPhaseStats({ ...king, phase: 3 })).toEqual({
      speed: 2.1,
      jumpCooldown: 40,
      shootCooldown: 35,
      bulletCount: 4,
      bulletSpread: 0.3,
      bulletSpeed: 3.7
    });
  });
});
