import { afterEach, describe, expect, it } from "vitest";
import {
  EFFECT_LIMITS,
  addScreenShake,
  getEffectStats,
  resetEffects,
  spawnAbilityBurst,
  spawnAbilityCelebration,
  spawnBurst,
  spawnBulletImpact,
  spawnConfetti,
  spawnFloatingText,
  spawnGateBurst,
  spawnLevelCompleteBurst,
  spawnMuzzleFlash,
  spawnParticles,
  spawnPortalBurst,
  spawnPushDust,
  spawnRelicBurst,
  spawnScreenFlash,
  spawnSwitchBurst,
  updateEffects
} from "../src/core/effects.js";
import { state } from "../src/core/state.js";

afterEach(() => {
  resetEffects();
  delete globalThis.window;
});

describe("эффекты", () => {
  it("частицы живут и исчезают", () => {
    spawnParticles(10, 10, "#ffffff", 8, 2);

    expect(getEffectStats().particles).toBe(8);

    for (let index = 0; index < 80; index++) {
      updateEffects();
    }

    expect(getEffectStats().particles).toBe(0);
  });

  it("конфетти исчезает", () => {
    spawnConfetti(0, 0, 30);

    expect(getEffectStats().confetti).toBe(30);

    for (let index = 0; index < 200; index++) {
      updateEffects();
    }

    expect(getEffectStats().confetti).toBe(0);
  });

  it("всплывающий текст исчезает", () => {
    spawnFloatingText(0, 0, "+1", "#ffd23d");

    expect(getEffectStats().texts).toBe(1);

    for (let index = 0; index < 60; index++) {
      updateEffects();
    }

    expect(getEffectStats().texts).toBe(0);
  });

  it("экранная вспышка исчезает", () => {
    spawnScreenFlash("#ffffff", 0.3, 18);

    expect(getEffectStats().screenFlashes).toBe(1);

    for (let index = 0; index < 20; index++) {
      updateEffects();
    }

    expect(getEffectStats().screenFlashes).toBe(0);
  });

  it("не даёт частицам разрастись", () => {
    spawnBurst(0, 0, { count: 1000 });

    expect(getEffectStats().particles).toBe(EFFECT_LIMITS.particles);
  });

  it("финиш даёт конфетти и вспышку", () => {
    spawnLevelCompleteBurst(0, 0, 960, 540);

    expect(getEffectStats().uiConfetti).toBeGreaterThan(0);
    expect(getEffectStats().screenFlashes).toBe(1);
  });

  it("выстрел и попадание дают искры", () => {
    spawnMuzzleFlash(0, 0);
    spawnBulletImpact(0, 0);

    expect(getEffectStats().particles).toBeGreaterThan(0);
    expect(getEffectStats().flashes).toBeGreaterThan(0);
    expect(getEffectStats().rings).toBeGreaterThan(0);
  });

  it("уважает prefers-reduced-motion", () => {
    globalThis.window = {
      matchMedia: () => ({ matches: true })
    };

    spawnConfetti(0, 0, 100);
    spawnScreenFlash("#ffffff", 0.3, 18);
    addScreenShake(10);

    expect(getEffectStats().confetti).toBe(24);
    expect(getEffectStats().screenFlashes).toBe(0);
    expect(state.screenShake).toBeCloseTo(3.5);
  });

  it("кнопка, решётка и толчок дают частицы", () => {
    spawnSwitchBurst(0, 0, "#f1c40f");
    expect(getEffectStats().particles).toBeGreaterThan(0);
    expect(getEffectStats().rings).toBeGreaterThan(0);
    resetEffects();

    spawnGateBurst(0, 0, "#f1c40f");
    expect(getEffectStats().particles).toBeGreaterThan(0);
    resetEffects();

    spawnPushDust(0, 0);
    expect(getEffectStats().particles).toBeGreaterThan(0);
  });

  it("получение способности даёт крупный фейерверк и конфетти", () => {
    spawnAbilityCelebration(100, 100, 960, 540);

    const stats = getEffectStats();
    expect(stats.uiConfetti).toBeGreaterThan(0);
    expect(stats.screenFlashes).toBe(1);
    expect(stats.rings).toBeGreaterThan(0);
    expect(stats.particles).toBeGreaterThan(0);
  });

  it("способность, реликвия и портал дают вспышки и кольца", () => {
    spawnAbilityBurst(0, 0);
    expect(getEffectStats().particles).toBeGreaterThan(0);
    expect(getEffectStats().rings).toBeGreaterThan(0);
    expect(getEffectStats().flashes).toBeGreaterThan(0);
    resetEffects();

    spawnRelicBurst(0, 0);
    expect(getEffectStats().particles).toBeGreaterThan(0);
    expect(getEffectStats().rings).toBeGreaterThan(0);
    expect(getEffectStats().flashes).toBeGreaterThan(0);
    resetEffects();

    spawnPortalBurst(0, 0, "#8bd3ff");
    expect(getEffectStats().particles).toBeGreaterThan(0);
    expect(getEffectStats().rings).toBeGreaterThan(0);
  });

  it("новые эффекты скромнее при prefers-reduced-motion", () => {
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    spawnAbilityBurst(0, 0);
    const reduced = getEffectStats().particles;
    resetEffects();

    globalThis.window = { matchMedia: () => ({ matches: false }) };
    spawnAbilityBurst(0, 0);
    const full = getEffectStats().particles;

    expect(reduced).toBeGreaterThan(0);
    expect(reduced).toBeLessThan(full);
  });
});
