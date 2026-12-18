import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PROFILE_KEY,
  cloneProfile,
  createEmptyProfile,
  loadProfile,
  sanitizeProfile,
  saveProfile
} from "../src/core/profile.js";

const originalLocalStorage = globalThis.localStorage;
let store;

beforeEach(() => {
  store = new Map();
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value))
  };
});

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

describe("профиль Большого мира", () => {
  it("без сохранения отдаёт пустой профиль", () => {
    expect(loadProfile()).toEqual({
      version: 1,
      bank: 0,
      abilities: { push: false, swim: false, hook: false, glide: false },
      upgrades: { hearts: 0, boots: 0, spring: 0, magnet: 0, lantern: 0 },
      unlocks: { darkLevel: false },
      worlds: {},
      story: { keeperStage: 0, seen: [] }
    });
  });

  it("сохраняется и читается обратно без потерь", () => {
    const profile = createEmptyProfile();
    profile.bank = 42;
    profile.abilities.push = true;
    profile.upgrades.magnet = 2;
    profile.worlds.forest = {
      levels: { "forest-1": { cleared: true, stars: 3, bestCoins: 12 } },
      relic: true,
      secretCleared: false,
      beam: true
    };
    profile.story = { keeperStage: 1, seen: ["intro"] };

    expect(saveProfile(profile)).toBe(true);
    expect(loadProfile()).toEqual(profile);
    expect(store.get(PROFILE_KEY)).toContain("\"bank\":42");
  });

  it("переживает битый JSON и не-объект", () => {
    store.set(PROFILE_KEY, "{oops");
    expect(loadProfile()).toEqual(createEmptyProfile());

    store.set(PROFILE_KEY, "[]");
    expect(loadProfile()).toEqual(createEmptyProfile());

    store.set(PROFILE_KEY, "null");
    expect(loadProfile()).toEqual(createEmptyProfile());
  });

  it("чинит частичный и мусорный профиль", () => {
    const clean = sanitizeProfile({
      bank: -5,
      abilities: { push: true, swim: "yes", unknown: true },
      upgrades: { hearts: 99, boots: -3, spring: 1.7, magnet: "2" },
      worlds: {
        forest: {
          levels: {
            "forest-1": { cleared: 1, stars: 9, bestCoins: -2 },
            "forest-2": { cleared: 0, stars: -1, bestCoins: 5.9 }
          },
          relic: 1,
          extra: "drop me"
        },
        "": { levels: {} },
        junk: "nope",
        outer: {
          beam: true,
          levels: {
            "outer-1": { cleared: true, stars: 3, bestCoins: 10 }
          }
        }
      },
      story: { keeperStage: -1, seen: ["intro", 5, "intro"] },
      unlocks: { darkLevel: true, extra: true },
      extraField: 123
    });

    expect(clean.bank).toBe(0);
    expect(clean.abilities).toEqual({ push: true, swim: false, hook: false, glide: false });
    expect(clean.upgrades).toEqual({ hearts: 2, boots: 0, spring: 1, magnet: 2, lantern: 0 });
    expect(clean.worlds.forest.levels["forest-1"]).toEqual({
      cleared: true,
      stars: 3,
      bestCoins: 0
    });
    expect(clean.worlds.forest.levels["forest-2"]).toEqual({
      cleared: false,
      stars: 0,
      bestCoins: 5
    });
    expect(clean.worlds.forest.relic).toBe(true);
    expect(clean.worlds.forest.secretCleared).toBe(false);
    expect(clean.worlds.forest.beam).toBe(false);
    expect(clean.worlds.forest.extra).toBeUndefined();
    expect(clean.worlds.junk).toBeUndefined();
    expect(clean.worlds.outer).toBeUndefined();
    expect(clean.story.keeperStage).toBe(0);
    expect(clean.story.seen).toEqual(["intro"]);
    expect(clean.unlocks).toEqual({ darkLevel: true });
    expect(clean.extraField).toBeUndefined();
  });

  it("отбрасывает неизвестные id миров и уровней", () => {
    const clean = sanitizeProfile({
      worlds: {
        forest: {
          levels: {
            "forest-1": { cleared: true, stars: 2, bestCoins: 5 },
            "forest-99": { cleared: true, stars: 3, bestCoins: 99 }
          },
          beam: true
        },
        "fake-world": {
          levels: { "fake-1": { cleared: true, stars: 3, bestCoins: 50 } },
          beam: true
        }
      }
    });

    expect(Object.keys(clean.worlds)).toEqual(["forest"]);
    expect(Object.keys(clean.worlds.forest.levels)).toEqual(["forest-1"]);
    expect(clean.worlds.forest.beam).toBe(true);
  });

  it("принимает пещерные уровни и отбрасывает чужие", () => {
    const clean = sanitizeProfile({
      worlds: {
        caves: {
          levels: {
            "caves-1": { cleared: true, stars: 2, bestCoins: 4 },
            "caves-99": { cleared: true, stars: 3, bestCoins: 9 }
          },
          relic: true,
          beam: false
        }
      }
    });

    expect(clean.worlds.caves.levels["caves-1"]).toEqual({
      cleared: true,
      stars: 2,
      bestCoins: 4
    });
    expect(clean.worlds.caves.levels["caves-99"]).toBeUndefined();
    expect(clean.worlds.caves.relic).toBe(true);
  });

  it("не трогает чужие ключи хранилища", () => {
    store.set("platformer.progress.v1", "{\"keep\":true}");
    saveProfile(createEmptyProfile());
    expect(store.get("platformer.progress.v1")).toBe("{\"keep\":true}");
  });

  it("не падает, если localStorage недоступен", () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      }
    };

    expect(loadProfile()).toEqual(createEmptyProfile());
    expect(saveProfile(createEmptyProfile())).toBe(false);
  });

  it("cloneProfile даёт независимую копию", () => {
    const profile = createEmptyProfile();
    profile.worlds.forest = { levels: {}, relic: false, secretCleared: false, beam: false };
    const copy = cloneProfile(profile);
    copy.worlds.forest.relic = true;
    expect(profile.worlds.forest.relic).toBe(false);
  });
});
