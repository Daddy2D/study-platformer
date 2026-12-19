import { describe, expect, it } from "vitest";
import { createEmptyProfile } from "../src/core/profile.js";
import { WORLDS } from "../src/data/worlds.js";
import {
  HUB_COLS,
  HUB_LANTERN,
  HUB_MAP,
  HUB_OBJECTS,
  HUB_ROWS,
  HUB_START_TILE,
  activateHubObject,
  findNearestHubObject,
  getHubPrompt,
  getHubWorldRoutes
} from "../src/game/hub-data.js";

const TILE = 48;

function object(worldId) {
  return HUB_OBJECTS.find(item => item.worldId === worldId);
}

function objectOfType(type) {
  return HUB_OBJECTS.find(item => item.type === type);
}

function near(rect) {
  return { x: rect.x - 20, y: rect.y - 20, w: 40, h: 40 };
}

function profileWithWorldBeams(worldIds) {
  const profile = createEmptyProfile();

  for (const worldId of worldIds) {
    profile.worlds[worldId] = {
      levels: {},
      relic: false,
      secretCleared: false,
      beam: true
    };
  }

  return profile;
}

describe("данные хаба", () => {
  it("карта 30×11, только пол и пустота", () => {
    expect(HUB_COLS).toBe(30);
    expect(HUB_ROWS).toBe(11);
    expect(HUB_MAP).toHaveLength(HUB_ROWS);

    for (const row of HUB_MAP) {
      expect(row).toHaveLength(HUB_COLS);
      expect(row).toMatch(/^[.G]+$/);
    }

    expect(HUB_MAP[9]).toBe("G".repeat(HUB_COLS));
    expect(HUB_MAP[10]).toBe("G".repeat(HUB_COLS));
    expect(HUB_MAP[HUB_START_TILE.y][HUB_START_TILE.x]).toBe(".");
    expect(HUB_MAP[HUB_START_TILE.y + 1][HUB_START_TILE.x]).toBe("G");
  });

  it("объекты внутри карты и не пересекаются", () => {
    const all = [...HUB_OBJECTS, { ...HUB_LANTERN, id: "lantern", type: "lantern" }];

    for (const item of all) {
      expect(item.x).toBeGreaterThanOrEqual(0);
      expect(item.y).toBeGreaterThanOrEqual(0);
      expect(item.x + item.w).toBeLessThanOrEqual(HUB_COLS);
      expect(item.y + item.h).toBeLessThanOrEqual(HUB_ROWS);
    }

    for (let first = 0; first < all.length; first++) {
      for (let second = first + 1; second < all.length; second++) {
        const a = all[first];
        const b = all[second];
        const overlap =
          a.x < b.x + b.w &&
          a.x + a.w > b.x &&
          a.y < b.y + b.h &&
          a.y + a.h > b.y;

        expect(overlap, `${a.id || a.worldId} и ${b.id || b.worldId}`).toBe(false);
      }
    }

    expect(object("classic")).toBeTruthy();

    for (const world of WORLDS) {
      expect(object(world.id), world.id).toBeTruthy();
    }

    expect(objectOfType("keeper")).toBeTruthy();
    expect(objectOfType("shop")).toBeTruthy();
  });

  it("маршруты ветвления мира связывают порталы по requires", () => {
    const routes = getHubWorldRoutes();

    expect(routes.map(route => `${route.fromWorldId}->${route.toWorldId}`)).toEqual([
      "forest->snow",
      "caves->sky",
      "snow->castle",
      "sky->castle",
      "castle->storm"
    ]);

    for (const route of routes) {
      expect(route.from.type).toBe("portal");
      expect(route.to.type).toBe("portal");
      expect(route.from.worldId).toBe(route.fromWorldId);
      expect(route.to.worldId).toBe(route.toWorldId);
    }
  });

  it("находит ближайший объект в радиусе", () => {
    const forest = object("forest");
    const forestCenter = {
      x: (forest.x + forest.w / 2) * TILE,
      y: (forest.y + forest.h / 2) * TILE
    };

    expect(findNearestHubObject(near(forestCenter))).toBe(forest);
    expect(findNearestHubObject({ x: 0, y: 0, w: 10, h: 10 })).toBeNull();

    const keeper = objectOfType("keeper");
    const shop = objectOfType("shop");
    const keeperCenterX = (keeper.x + keeper.w / 2) * TILE;
    const between = {
      x: keeperCenterX + 22,
      y: (keeper.y + keeper.h / 2) * TILE - 20,
      w: 40,
      h: 40
    };

    expect(findNearestHubObject(between)).toBe(keeper);
    expect(findNearestHubObject({ x: -500, y: -500, w: 5, h: 5 })).toBeNull();
    expect(shop).toBeTruthy();
  });

  it("подсказки у арок, Смотрителя и лавки", () => {
    const empty = createEmptyProfile();
    const forestBeam = profileWithWorldBeams(["forest"]);
    const cavesBeam = profileWithWorldBeams(["caves"]);
    const branches = profileWithWorldBeams(["forest", "caves", "snow", "sky"]);
    const castleBeam = profileWithWorldBeams([
      "forest",
      "caves",
      "snow",
      "sky",
      "castle"
    ]);
    const castleNeed =
      "нужны лучи миров: «Снежные шпили» и «Небесные сады»";

    expect(getHubPrompt(object("forest"), empty)).toBe("Войти: «Шёпот леса»");
    expect(getHubPrompt(object("caves"), empty)).toBe("Войти: «Хрустальные пещеры»");
    expect(getHubPrompt(object("snow"), empty)).toBe(
      "«Снежные шпили»: нужен луч мира «Шёпот леса»"
    );
    expect(getHubPrompt(object("snow"), forestBeam)).toBe(
      "Войти: «Снежные шпили»"
    );
    expect(getHubPrompt(object("sky"), empty)).toBe(
      "«Небесные сады»: нужен луч мира «Хрустальные пещеры»"
    );
    expect(getHubPrompt(object("sky"), forestBeam)).toBe(
      "«Небесные сады»: нужен луч мира «Хрустальные пещеры»"
    );
    expect(getHubPrompt(object("sky"), cavesBeam)).toBe(
      "Войти: «Небесные сады»"
    );
    expect(getHubPrompt(object("castle"), empty)).toBe(
      `«Каменный замок»: ${castleNeed}`
    );
    expect(getHubPrompt(object("castle"), branches)).toBe(
      "Войти: «Каменный замок»"
    );
    expect(getHubPrompt(object("storm"), branches)).toBe(
      "«Грозовой край»: нужен луч мира «Каменный замок»"
    );
    expect(getHubPrompt(object("storm"), castleBeam)).toBe(
      "Войти: «Грозовой край»"
    );
    expect(getHubPrompt(object("classic"), empty)).toBe("Классика: 8 уровней");
    expect(getHubPrompt(objectOfType("keeper"), empty)).toBe(
      "Поговорить со Смотрителем"
    );
    expect(getHubPrompt(objectOfType("shop"), empty)).toBe("Лавка Смотрителя");
  });

  it("действия арок и персонажей", () => {
    const empty = createEmptyProfile();
    const forestBeam = profileWithWorldBeams(["forest"]);
    const cavesBeam = profileWithWorldBeams(["caves"]);
    const branches = profileWithWorldBeams(["forest", "caves", "snow", "sky"]);
    const castleBeam = profileWithWorldBeams([
      "forest",
      "caves",
      "snow",
      "sky",
      "castle"
    ]);

    expect(activateHubObject(object("forest"), empty)).toEqual({
      kind: "world",
      worldId: "forest"
    });
    expect(activateHubObject(object("classic"), empty)).toEqual({
      kind: "classic"
    });
    expect(activateHubObject(objectOfType("keeper"), empty)).toEqual({
      kind: "keeper"
    });
    expect(activateHubObject(objectOfType("shop"), empty)).toEqual({
      kind: "shop"
    });
    expect(activateHubObject(object("caves"), empty)).toEqual({
      kind: "world",
      worldId: "caves"
    });
    expect(activateHubObject(object("snow"), empty)).toEqual({
      kind: "message",
      speaker: "Смотритель",
      lines: ["Нужен луч мира «Шёпот леса»."]
    });
    expect(activateHubObject(object("snow"), forestBeam)).toEqual({
      kind: "world",
      worldId: "snow"
    });
    expect(activateHubObject(object("sky"), empty)).toEqual({
      kind: "message",
      speaker: "Смотритель",
      lines: ["Нужен луч мира «Хрустальные пещеры»."]
    });
    expect(activateHubObject(object("sky"), cavesBeam)).toEqual({
      kind: "world",
      worldId: "sky"
    });
    expect(activateHubObject(object("castle"), empty)).toEqual({
      kind: "message",
      speaker: "Смотритель",
      lines: ["Нужны лучи миров: «Снежные шпили» и «Небесные сады»."]
    });
    expect(activateHubObject(object("castle"), branches)).toEqual({
      kind: "world",
      worldId: "castle"
    });
    expect(activateHubObject(object("storm"), branches)).toEqual({
      kind: "message",
      speaker: "Смотритель",
      lines: ["Нужен луч мира «Каменный замок»."]
    });
    expect(activateHubObject(object("storm"), castleBeam)).toEqual({
      kind: "world",
      worldId: "storm"
    });
  });
});
