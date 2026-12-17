import { describe, expect, it } from "vitest";
import { BIOME_KITS } from "../src/game/render/biomes.js";
import {
  MAX_LIGHTS,
  collectLights,
  drawLighting
} from "../src/game/render/lighting.js";

function emptyState(overrides = {}) {
  return {
    player: { x: 100, y: 100, w: 40, h: 40 },
    checkpoints: [],
    exits: [],
    bullets: [],
    abilityPickups: [],
    relics: [],
    ...overrides
  };
}

describe("свет", () => {
  it("в пустом лесу есть только источник игрока", () => {
    const lights = collectLights(emptyState(), BIOME_KITS.forest, null);

    expect(lights).toHaveLength(1);
    expect(lights[0].x).toBe(120);
    expect(lights[0].y).toBe(120);
    expect(lights[0].radius).toBe(220);
    expect(typeof lights[0].color).toBe("string");
    expect(lights[0].strength).toBeGreaterThan(0);
  });

  it("фонарик увеличивает радиус света игрока", () => {
    const lights = collectLights(emptyState(), BIOME_KITS.forest, {
      lightMultiplier: 1.6
    });

    expect(lights[0].radius).toBeCloseTo(352, 6);
  });

  it("источники всех типов попадают в список", () => {
    const state = emptyState({
      checkpoints: [
        { x: 0, y: 0, w: 48, h: 48, active: true },
        { x: 50, y: 0, w: 48, h: 48, active: false }
      ],
      exits: [{ x: 200, y: 0, w: 48, h: 48 }],
      bullets: [{ x: 300, y: 0, w: 12, h: 12 }],
      abilityPickups: [
        { x: 400, y: 0, w: 48, h: 48, taken: false },
        { x: 450, y: 0, w: 48, h: 48, taken: true }
      ],
      relics: [{ x: 500, y: 0, w: 48, h: 48, taken: false }]
    });
    const lights = collectLights(state, BIOME_KITS.castle, null);
    const radii = lights.map(light => Math.round(light.radius)).sort((a, b) => a - b);

    expect(lights).toHaveLength(6);
    expect(radii).toEqual([60, 90, 90, 120, 140, 220]);
  });

  it("список обрезается до MAX_LIGHTS, первым идёт игрок", () => {
    const checkpoints = Array.from({ length: 50 }, (_, index) => ({
      x: index * 10,
      y: 0,
      w: 48,
      h: 48,
      active: true
    }));
    const lights = collectLights(
      emptyState({ checkpoints }),
      BIOME_KITS.forest,
      null
    );

    expect(MAX_LIGHTS).toBe(24);
    expect(lights).toHaveLength(24);
    expect(lights[0].radius).toBe(220);
    expect(lights[0].x).toBe(120);
  });

  it("игрок передаётся явно: реальный state не хранит поле player", () => {
    const gameState = {
      checkpoints: [],
      exits: [],
      bullets: [],
      abilityPickups: [],
      relics: []
    };
    const lights = collectLights(gameState, BIOME_KITS.forest, null, {
      x: 100,
      y: 100,
      w: 40,
      h: 40
    });

    expect(lights).toHaveLength(1);
    expect(lights[0].x).toBe(120);
    expect(lights[0].y).toBe(120);
  });

  it("фонарик из тюнинга увеличивает свет игрока при явной передаче", () => {
    const lights = collectLights(
      { checkpoints: [], exits: [], bullets: [], abilityPickups: [], relics: [] },
      BIOME_KITS.forest,
      { lightMultiplier: 1.6 },
      { x: 0, y: 0, w: 40, h: 40 }
    );

    expect(lights[0].radius).toBeCloseTo(352, 6);
  });

  it("вода даёт мягкий свет и не пробивает лимит", () => {
    const one = collectLights(
      emptyState({ waters: [{ x: 0, y: 0, w: 96, h: 48 }] }),
      BIOME_KITS.caves,
      null
    );

    expect(one).toHaveLength(2);
    expect(one[1].color).toBe("#7fe8ff");
    expect(one[1].radius).toBe(130);

    const many = Array.from({ length: 20 }, (_, index) => ({
      x: index * 48,
      y: 0,
      w: 48,
      h: 48
    }));
    const capped = collectLights(emptyState({ waters: many }), BIOME_KITS.caves, null);

    expect(capped).toHaveLength(9);

    const checkpoints = Array.from({ length: 50 }, (_, index) => ({
      x: index * 10,
      y: 0,
      w: 48,
      h: 48,
      active: true
    }));
    const clipped = collectLights(
      emptyState({ checkpoints, waters: many }),
      BIOME_KITS.caves,
      null
    );

    expect(clipped).toHaveLength(MAX_LIGHTS);
  });

  it("функция отрисовки экспортирована", () => {
    expect(typeof drawLighting).toBe("function");
  });
});
