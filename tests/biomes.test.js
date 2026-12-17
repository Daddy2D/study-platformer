import { describe, expect, it } from "vitest";
import {
  BIOME_KITS,
  getBiomeKit,
  parallaxShift
} from "../src/game/render/biomes.js";

const IDS = ["grass", "forest", "snow", "castle", "hub"];
const PARTICLES = ["pollen", "leaves", "snow", "embers", "fireflies", "none"];

describe("биом-киты", () => {
  it("есть пять китов с обязательными полями", () => {
    for (const id of IDS) {
      const kit = BIOME_KITS[id];

      expect(kit, id).toBeTruthy();
      expect(kit.id, id).toBe(id);
      expect(kit.name.length, id).toBeGreaterThan(2);
      expect(typeof kit.ambient, id).toBe("number");
      expect(kit.ambient, id).toBeGreaterThanOrEqual(0);
      expect(kit.ambient, id).toBeLessThanOrEqual(0.3);

      for (const key of ["top", "middle", "bottom", "sunColor", "sunGlow"]) {
        expect(typeof kit.sky[key], `${id}.sky.${key}`).toBe("string");
        expect(kit.sky[key].length, `${id}.sky.${key}`).toBeGreaterThan(0);
      }

      expect(Array.isArray(kit.layers), id).toBe(true);
      expect(kit.layers.length, id).toBeGreaterThanOrEqual(2);

      for (const layer of kit.layers) {
        expect(typeof layer.kind, id).toBe("string");
        expect(typeof layer.factor, id).toBe("number");
        expect(typeof layer.color, id).toBe("string");
      }

      expect(PARTICLES, id).toContain(kit.particles);
      expect(kit.tiles.surface.length, id).toBeGreaterThan(0);
      expect(kit.tiles.surfaceEdge.length, id).toBeGreaterThan(0);
      expect(kit.tiles.dirt.length, id).toBeGreaterThan(0);
      expect(kit.tiles.dirtDark.length, id).toBeGreaterThan(0);
      expect(kit.tiles.accent.length, id).toBeGreaterThan(0);
      expect(Array.isArray(kit.tiles.decor), id).toBe(true);
      expect(kit.tiles.decor.length, id).toBeGreaterThan(0);
    }
  });

  it("у леса и лугов минимум по три слоя параллакса", () => {
    const forestKinds = BIOME_KITS.forest.layers.map(layer => layer.kind);
    const grassKinds = BIOME_KITS.grass.layers.map(layer => layer.kind);

    expect(BIOME_KITS.forest.layers.length).toBeGreaterThanOrEqual(3);
    expect(forestKinds).toContain("trunks");
    expect(forestKinds).toContain("canopy");
    expect(forestKinds).toContain("wisps");

    expect(BIOME_KITS.grass.layers.length).toBeGreaterThanOrEqual(3);
    expect(grassKinds).toContain("hills");
    expect(grassKinds).toContain("trees");
    expect(grassKinds).toContain("clouds");
  });

  it("затемнение по биомам", () => {
    expect(BIOME_KITS.grass.ambient).toBe(0);
    expect(BIOME_KITS.forest.ambient).toBe(0.12);
    expect(BIOME_KITS.snow.ambient).toBe(0);
    expect(BIOME_KITS.castle.ambient).toBe(0.2);
    expect(BIOME_KITS.hub.ambient).toBe(0.18);
  });

  it("неизвестный биом падает в траву", () => {
    expect(getBiomeKit("nope").id).toBe("grass");
    expect(getBiomeKit("forest")).toBe(BIOME_KITS.forest);
  });

  it("параллакс масштабирует сдвиг камеры", () => {
    expect(parallaxShift(1000, 0.25)).toBe(250);
    expect(parallaxShift(500, 0)).toBe(0);
  });
});
