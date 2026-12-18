import { describe, expect, it } from "vitest";
import {
  buildBossPhaseRing,
  buildBossVolley
} from "../src/game/boss-patterns.js";

const stats = {
  bulletSpeed: 4,
  bulletCount: 3,
  bulletSpread: 0.2
};

function boss(overrides = {}) {
  return {
    type: "default",
    phase: 1,
    speedPhase1: 1,
    speedPhase2: 1.2,
    speedPhase3: 1.4,
    jumpCooldown1: 60,
    jumpCooldown2: 50,
    jumpCooldown3: 40,
    shootCooldown1: 60,
    shootCooldown2: 50,
    shootCooldown3: 40,
    bulletCount1: stats.bulletCount,
    bulletCount2: stats.bulletCount,
    bulletCount3: stats.bulletCount,
    bulletSpread1: stats.bulletSpread,
    bulletSpread2: stats.bulletSpread,
    bulletSpread3: stats.bulletSpread,
    bulletSpeed1: stats.bulletSpeed,
    bulletSpeed2: stats.bulletSpeed,
    bulletSpeed3: stats.bulletSpeed,
    ...overrides
  };
}

describe("паттерны атак боссов", () => {
  it("обычный босс стреляет веером по игроку", () => {
    const volley = buildBossVolley(boss(), 200, 0);
    expect(volley).toHaveLength(3);
    for (const shot of volley) {
      expect(Number.isFinite(shot.vx)).toBe(true);
      expect(Number.isFinite(shot.vy)).toBe(true);
      expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(4, 5);
    }
  });

  it("у каждого типа босса свой рисунок залпа", () => {
    const normal = buildBossVolley(boss({ type: "default" }), 200, 0);
    const snow = buildBossVolley(boss({ type: "snow" }), 200, 0);
    const caves = buildBossVolley(boss({ type: "caves" }), 200, 0);
    const sky = buildBossVolley(boss({ type: "sky" }), 200, 0);
    const castle = buildBossVolley(boss({ type: "castle" }), 200, 0);
    const storm = buildBossVolley(boss({ type: "storm" }), 200, 0);

    expect(snow.length).toBeGreaterThan(normal.length);
    expect(caves.length).toBeGreaterThan(0);
    expect(sky.length).toBe(normal.length + 1);
    expect(castle.length).toBe(normal.length);
    expect(castle[0].vy).not.toBe(normal[0].vy);
    expect(storm.length).toBe(normal.length + 3);
  });

  it("король в третьей фазе бьёт кольцом и веером", () => {
    const volley = buildBossVolley(
      boss({ type: "king", phase: 3, maxPhase: 3 }),
      200,
      0
    );

    expect(volley).toHaveLength(11);
  });

  it("кольцо при смене фазы: 8 лучей, у короля 12", () => {
    expect(buildBossPhaseRing(boss({ type: "default" }))).toHaveLength(8);
    expect(buildBossPhaseRing(boss({ type: "king", maxPhase: 3 }))).toHaveLength(12);
  });
});
