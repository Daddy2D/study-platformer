import { describe, expect, it } from "vitest";
import {
  BIOME_KITS,
  getBiomeKit,
  parallaxShift
} from "../src/game/render/biomes.js";

const IDS = ["grass", "forest", "caves", "snow", "sky", "castle", "storm", "hub"];
const PARTICLES = ["pollen", "leaves", "spores", "snow", "petals", "embers", "sparks", "fireflies", "rain", "none"];

describe("биом-киты", () => {
  it("есть восемь китов с обязательными полями", () => {
    for (const id of IDS) {
      const kit = BIOME_KITS[id];

      expect(kit, id).toBeTruthy();
      expect(kit.id, id).toBe(id);
      expect(kit.name.length, id).toBeGreaterThan(2);
      expect(typeof kit.ambient, id).toBe("number");
      expect(kit.ambient, id).toBeGreaterThanOrEqual(0);
      expect(kit.ambient, id).toBeLessThanOrEqual(id === "storm" ? 1 : 0.6);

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
    expect(BIOME_KITS.caves.ambient).toBeGreaterThanOrEqual(0.5);
    expect(BIOME_KITS.snow.ambient).toBe(0);
    expect(BIOME_KITS.castle.ambient).toBe(0.5);
    expect(BIOME_KITS.storm.ambient).toBe(1);
    expect(BIOME_KITS.hub.ambient).toBe(0.18);
  });

  it("у снегов обновлённый кит: аврора, шпили и снег", () => {
    const snow = BIOME_KITS.snow;
    const kinds = snow.layers.map(layer => layer.kind);

    expect(snow.layers.length).toBeGreaterThanOrEqual(5);
    expect(kinds).toContain("aurora");
    expect(kinds).toContain("iceSpires");
    expect(kinds).toContain("peaks");
    expect(kinds).toContain("snowhills");
    expect(snow.particles).toBe("snow");
    expect(snow.ambient).toBe(0);
  });

  it("у пещер есть слои и палитра воды", () => {
    const kinds = BIOME_KITS.caves.layers.map(layer => layer.kind);

    expect(kinds).toContain("caveWalls");
    expect(kinds).toContain("stalactites");
    expect(kinds).toContain("crystals");
    expect(BIOME_KITS.caves.particles).toBe("spores");
    expect(typeof BIOME_KITS.caves.water.surface).toBe("string");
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

describe("небесный кит", () => {
  it("у небес рассвет, острова, арки, птицы и лепестки", () => {
    const sky = BIOME_KITS.sky;

    expect(sky.ambient).toBe(0);
    const kinds = sky.layers.map(layer => layer.kind);
    expect(kinds).toContain("islands");
    expect(kinds).toContain("arches");
    expect(kinds).toContain("clouds");
    expect(kinds).toContain("birds");
    expect(sky.particles).toBe("petals");
    expect(sky.tiles.decor).toEqual(
      expect.arrayContaining(["cloud", "stone", "waterfall"])
    );
  });
});

describe("обновлённый замок", () => {
  it("у замка ночные башни, знамёна, окна и искры", () => {
    const castle = BIOME_KITS.castle;
    const kinds = castle.layers.map(layer => layer.kind);

    expect(kinds).toContain("towers");
    expect(kinds).toContain("banners");
    expect(kinds).toContain("mist");
    expect(kinds).toContain("clouds");
    expect(castle.particles).toBe("sparks");
    expect(castle.tiles.decor).toEqual(
      expect.arrayContaining(["stone", "torch", "banner", "window"])
    );
  });
});

describe("грозовой кит", () => {
  it("у грозы непроглядная тьма, тучи, дождь и факельный акцент", () => {
    const storm = BIOME_KITS.storm;
    const kinds = storm.layers.map(layer => layer.kind);
    expect(storm.ambient).toBe(1);
    expect(storm.particles).toBe("rain");
    expect(kinds).toContain("clouds");
    expect(kinds).toContain("peaks");
    expect(kinds).toContain("mist");
    expect(storm.tiles.decor).toEqual(expect.arrayContaining(["stone", "crystal", "torch"]));
  });
});
