import { describe, expect, it } from "vitest";
import { SETTINGS, applySettingsOverrides } from "../src/core/settings.js";
import { state } from "../src/core/state.js";
import { createEmptyProfile } from "../src/core/profile.js";
import {
  CLASSIC_WORLD,
  KEEPER_LINES,
  WORLDS,
  findWorld,
  getMainLevels,
  getWorldLevel
} from "../src/data/worlds.js";
import {
  MAX_LIVES,
  SECRET_CLEAR_BONUS,
  STAR_BONUS,
  applyLevelResult,
  applyBigWorldTuning,
  buyUpgrade,
  countBeams,
  getBigWorldTuning,
  getShopView,
  getWorldMapView,
  grantAbility,
  describeWorldRequirement,
  grantRelic,
  isLevelUnlocked,
  isWorldUnlocked,
  talkToKeeper,
  unlockShopFeature
} from "../src/game/big-world.js";

function withBeams(count) {
  const profile = createEmptyProfile();
  const known = ["forest", "caves", "snow", "sky", "castle"];

  for (let index = 0; index < count; index++) {
    profile.worlds[known[index % known.length]] = {
      levels: {},
      relic: false,
      secretCleared: false,
      beam: true
    };
  }

  return profile;
}

function withWorldBeams(worldIds) {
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

function completeForestMain(profile) {
  let current = profile;

  for (const levelId of ["forest-1", "forest-2", "forest-3", "forest-4"]) {
    current = applyLevelResult(current, "forest", levelId, { coins: 0, stars: 0 }).profile;
  }

  return current;
}

describe("данные миров", () => {
  it("шесть миров и классика", () => {
    expect(WORLDS.map(world => world.id)).toEqual([
      "forest",
      "caves",
      "snow",
      "sky",
      "castle",
      "storm"
    ]);
    expect(CLASSIC_WORLD).toEqual({ id: "classic", name: "Классика", biome: "grass" });
    expect(WORLDS.filter(world => world.ready).map(world => world.id)).toEqual([
      "forest",
      "caves",
      "snow",
      "sky",
      "castle",
      "storm"
    ]);
    expect(findWorld("forest").name).toBe("Шёпот леса");
    expect(findWorld("caves").name).toBe("Хрустальные пещеры");
    expect(findWorld("snow").name).toBe("Снежные шпили");
    expect(findWorld("sky").name).toBe("Небесные сады");
    expect(findWorld("castle").name).toBe("Каменный замок");
    expect(findWorld("storm").name).toBe("Грозовой край");
    expect(findWorld("storm").biome).toBe("storm");
    expect(findWorld("forest").requires).toEqual([]);
    expect(findWorld("caves").requires).toEqual([]);
    expect(findWorld("snow").requires).toEqual(["forest"]);
    expect(findWorld("sky").requires).toEqual(["caves"]);
    expect(findWorld("castle").requires).toEqual(["snow", "sky"]);
    expect(findWorld("storm").requires).toEqual(["castle"]);
    expect(findWorld("nope")).toBeNull();
  });

  it("у леса 4 основных уровня и секретный", () => {
    expect(getMainLevels("forest").map(level => level.id)).toEqual([
      "forest-1",
      "forest-2",
      "forest-3",
      "forest-4"
    ]);
    expect(getWorldLevel("forest", "forest-secret").kind).toBe("secret");
    expect(getWorldLevel("forest", "forest-2").grantsAbility).toBe("push");
    expect(getWorldLevel("forest", "forest-3").hasRelic).toBe(true);
    expect(getWorldLevel("forest", "forest-4").bossName).toBe("Лесной страж");
    expect(getWorldLevel("forest", "nope")).toBeNull();
  });

  it("у пещер 4 основных уровня и секретный", () => {
    expect(getMainLevels("caves").map(level => level.id)).toEqual([
      "caves-1",
      "caves-2",
      "caves-3",
      "caves-4"
    ]);
    expect(getWorldLevel("caves", "caves-secret").kind).toBe("secret");
    expect(getWorldLevel("caves", "caves-2").grantsAbility).toBe("swim");
    expect(getWorldLevel("caves", "caves-3").hasRelic).toBe(true);
    expect(getWorldLevel("caves", "caves-4").bossType).toBe("caves");
    expect(getWorldLevel("caves", "caves-4").bossName).toBe("Хранитель глубин");
    expect(getWorldLevel("caves", "nope")).toBeNull();
  });

  it("у снегов 4 основных уровня и секретный", () => {
    expect(getMainLevels("snow").map(level => level.id)).toEqual([
      "snow-1",
      "snow-2",
      "snow-3",
      "snow-4"
    ]);
    expect(getWorldLevel("snow", "snow-secret").kind).toBe("secret");
    expect(getWorldLevel("snow", "snow-2").grantsAbility).toBe("hook");
    expect(getWorldLevel("snow", "snow-3").hasRelic).toBe(true);
    expect(getWorldLevel("snow", "snow-4").bossType).toBe("snow");
    expect(getWorldLevel("snow", "snow-4").bossName).toBe("Ледяной страж");
    expect(getWorldLevel("snow", "nope")).toBeNull();
  });

  it("у небес 4 основных уровня и секретный", () => {
    expect(getMainLevels("sky").map(level => level.id)).toEqual([
      "sky-1",
      "sky-2",
      "sky-3",
      "sky-4"
    ]);
    expect(getWorldLevel("sky", "sky-secret").kind).toBe("secret");
    expect(getWorldLevel("sky", "sky-2").grantsAbility).toBe("glide");
    expect(getWorldLevel("sky", "sky-3").hasRelic).toBe(true);
    expect(getWorldLevel("sky", "sky-4").bossType).toBe("sky");
    expect(getWorldLevel("sky", "sky-4").bossName).toBe("Небесный страж");
    expect(getWorldLevel("sky", "nope")).toBeNull();
  });

  it("у замка 4 основных уровня и секретный, все способности", () => {
    expect(getMainLevels("castle").map(level => level.id)).toEqual([
      "castle-1",
      "castle-2",
      "castle-3",
      "castle-4"
    ]);
    expect(getWorldLevel("castle", "castle-secret").kind).toBe("secret");
    expect(getWorldLevel("castle", "castle-3").hasRelic).toBe(true);
    expect(getWorldLevel("castle", "castle-4").bossType).toBe("king");
    expect(getWorldLevel("castle", "castle-4").bossName).toBe("Каменный король");
    expect(getWorldLevel("castle", "nope")).toBeNull();

    for (const id of ["castle-1", "castle-2", "castle-3", "castle-4", "castle-secret"]) {
      const level = getWorldLevel("castle", id);
      expect(level.requiredAbilities, id).toEqual(
        expect.arrayContaining(["push", "swim", "hook", "glide"])
      );
    }
  });
});

describe("правила Большого мира", () => {
  it("мир открывается по лучам и готовности", () => {
    const empty = createEmptyProfile();

    expect(countBeams(empty)).toBe(0);
    expect(
      countBeams({
        worlds: {
          forest: { beam: true },
          junk: { beam: true }
        }
      })
    ).toBe(1);

    expect(isWorldUnlocked(empty, findWorld("forest"))).toBe(true);
    expect(isWorldUnlocked(empty, findWorld("caves"))).toBe(true);
    expect(
      isWorldUnlocked(withWorldBeams(["forest"]), { ready: false, requires: [] })
    ).toBe(false);
    expect(
      isWorldUnlocked(withWorldBeams(["forest"]), { ready: true, requires: [] })
    ).toBe(true);

    expect(isWorldUnlocked(empty, findWorld("snow"))).toBe(false);
    expect(isWorldUnlocked(withWorldBeams(["caves"]), findWorld("snow"))).toBe(false);
    expect(isWorldUnlocked(withWorldBeams(["forest"]), findWorld("snow"))).toBe(true);

    expect(isWorldUnlocked(empty, findWorld("sky"))).toBe(false);
    expect(isWorldUnlocked(withWorldBeams(["forest"]), findWorld("sky"))).toBe(false);
    expect(isWorldUnlocked(withWorldBeams(["caves"]), findWorld("sky"))).toBe(true);

    expect(isWorldUnlocked(withWorldBeams(["snow"]), findWorld("castle"))).toBe(false);
    expect(isWorldUnlocked(withWorldBeams(["sky"]), findWorld("castle"))).toBe(false);
    expect(
      isWorldUnlocked(withWorldBeams(["forest", "caves", "snow"]), findWorld("castle"))
    ).toBe(false);
    expect(
      isWorldUnlocked(
        withWorldBeams(["forest", "caves", "snow", "sky"]),
        findWorld("castle")
      )
    ).toBe(true);

    expect(
      isWorldUnlocked(
        withWorldBeams(["forest", "caves", "snow", "sky"]),
        findWorld("storm")
      )
    ).toBe(false);
    expect(
      isWorldUnlocked(
        withWorldBeams(["forest", "caves", "snow", "sky", "castle"]),
        findWorld("storm")
      )
    ).toBe(true);

    expect(describeWorldRequirement(findWorld("forest"))).toBe("");
    expect(describeWorldRequirement(findWorld("snow"))).toBe(
      "нужен луч мира «Шёпот леса»"
    );
    expect(describeWorldRequirement(findWorld("castle"))).toBe(
      "нужны лучи миров: «Снежные шпили» и «Небесные сады»"
    );
  });

  it("уровни идут по порядку, секрет — по реликвии", () => {
    const empty = createEmptyProfile();

    expect(isLevelUnlocked(empty, "forest", "forest-1")).toBe(true);
    expect(isLevelUnlocked(empty, "forest", "forest-2")).toBe(false);
    expect(isLevelUnlocked(empty, "forest", "forest-secret")).toBe(false);
    expect(isLevelUnlocked(empty, "caves", "caves-1")).toBe(true);
    expect(isLevelUnlocked(empty, "caves", "caves-2")).toBe(false);
    expect(isLevelUnlocked(empty, "caves", "caves-secret")).toBe(false);
    expect(isLevelUnlocked(empty, "snow", "snow-1")).toBe(false);
    expect(isLevelUnlocked(withWorldBeams(["forest"]), "snow", "snow-1")).toBe(true);
    expect(isLevelUnlocked(withWorldBeams(["forest"]), "snow", "snow-2")).toBe(false);
    expect(isLevelUnlocked(empty, "sky", "sky-1")).toBe(false);
    expect(isLevelUnlocked(withWorldBeams(["caves"]), "sky", "sky-1")).toBe(true);
    expect(isLevelUnlocked(withWorldBeams(["caves"]), "sky", "sky-2")).toBe(false);
    expect(isLevelUnlocked(withWorldBeams(["snow"]), "castle", "castle-1")).toBe(false);
    expect(
      isLevelUnlocked(
        withWorldBeams(["forest", "caves", "snow", "sky"]),
        "castle",
        "castle-1"
      )
    ).toBe(true);
    expect(
      isLevelUnlocked(
        withWorldBeams(["forest", "caves", "snow", "sky"]),
        "castle",
        "castle-2"
      )
    ).toBe(false);
    expect(isLevelUnlocked(empty, "forest", "nope")).toBe(false);

    const afterFirst = applyLevelResult(empty, "forest", "forest-1", {
      coins: 0,
      stars: 1
    }).profile;

    expect(isLevelUnlocked(afterFirst, "forest", "forest-2")).toBe(true);
    expect(isLevelUnlocked(afterFirst, "forest", "forest-3")).toBe(false);

    const withRelic = grantRelic(afterFirst, "forest").profile;
    expect(isLevelUnlocked(withRelic, "forest", "forest-secret")).toBe(true);
  });

  it("копилка получает только улучшения результата", () => {
    const empty = createEmptyProfile();
    const first = applyLevelResult(empty, "forest", "forest-1", { coins: 10, stars: 2 });

    expect(STAR_BONUS).toBe(5);
    expect(SECRET_CLEAR_BONUS).toBe(25);
    expect(MAX_LIVES).toBe(5);
    expect(first.gains).toEqual({
      bankCoins: 10 + 2 * STAR_BONUS,
      starsGained: 2,
      firstClear: true,
      abilityGained: null,
      beamGained: false,
      secretBonus: 0
    });
    expect(first.profile.bank).toBe(20);
    expect(empty.bank).toBe(0);

    const same = applyLevelResult(first.profile, "forest", "forest-1", { coins: 10, stars: 2 });
    expect(same.gains.bankCoins).toBe(0);
    expect(same.gains.firstClear).toBe(false);
    expect(same.gains.starsGained).toBe(0);
    expect(same.profile.bank).toBe(20);

    const better = applyLevelResult(same.profile, "forest", "forest-1", { coins: 15, stars: 3 });
    expect(better.gains.bankCoins).toBe(5 + STAR_BONUS);
    expect(better.gains.starsGained).toBe(1);
    expect(better.profile.bank).toBe(30);

    const worse = applyLevelResult(better.profile, "forest", "forest-1", { coins: 5, stars: 1 });
    expect(worse.gains.bankCoins).toBe(0);
    expect(worse.gains.starsGained).toBe(0);
    expect(worse.profile.bank).toBe(30);
    expect(worse.profile.worlds.forest.levels["forest-1"]).toEqual({
      cleared: true,
      stars: 3,
      bestCoins: 15
    });
  });

  it("способность forest-2 выдаётся и без кристалла", () => {
    const empty = createEmptyProfile();
    const before = JSON.stringify(empty);
    const result = applyLevelResult(empty, "forest", "forest-2", { coins: 0, stars: 0 });

    expect(result.gains.abilityGained).toBe("push");
    expect(result.profile.abilities.push).toBe(true);
    expect(empty.abilities.push).toBe(false);
    expect(JSON.stringify(empty)).toBe(before);

    const again = applyLevelResult(result.profile, "forest", "forest-2", { coins: 3, stars: 1 });
    expect(again.gains.abilityGained).toBeNull();
  });

  it("луч мира дают только четыре основных уровня", () => {
    let profile = createEmptyProfile();

    for (const levelId of ["forest-1", "forest-2", "forest-3"]) {
      const result = applyLevelResult(profile, "forest", levelId, { coins: 0, stars: 0 });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }

    const secret = applyLevelResult(profile, "forest", "forest-secret", { coins: 20, stars: 3 });
    expect(secret.gains.beamGained).toBe(false);
    expect(secret.gains.secretBonus).toBe(SECRET_CLEAR_BONUS);
    expect(secret.gains.bankCoins).toBe(20 + 3 * STAR_BONUS + SECRET_CLEAR_BONUS);
    expect(countBeams(secret.profile)).toBe(0);
    expect(secret.profile.worlds.forest.secretCleared).toBe(true);

    const secretAgain = applyLevelResult(secret.profile, "forest", "forest-secret", { coins: 20, stars: 3 });
    expect(secretAgain.gains.secretBonus).toBe(0);
    expect(secretAgain.gains.bankCoins).toBe(0);

    const fourth = applyLevelResult(secret.profile, "forest", "forest-4", { coins: 0, stars: 0 });
    expect(fourth.gains.beamGained).toBe(true);
    expect(fourth.profile.worlds.forest.beam).toBe(true);
    expect(countBeams(fourth.profile)).toBe(1);

    const fifth = applyLevelResult(fourth.profile, "forest", "forest-4", { coins: 5, stars: 1 });
    expect(fifth.gains.beamGained).toBe(false);
  });

  it("способность swim выдаётся в caves-2 и без кристалла", () => {
    const empty = createEmptyProfile();
    const result = applyLevelResult(empty, "caves", "caves-2", {
      coins: 0,
      stars: 0
    });

    expect(result.gains.abilityGained).toBe("swim");
    expect(result.profile.abilities.swim).toBe(true);
    expect(result.profile.abilities.push).toBe(false);
  });

  it("четыре основных уровня пещер дают луч", () => {
    let profile = createEmptyProfile();

    for (const levelId of ["caves-1", "caves-2", "caves-3"]) {
      const result = applyLevelResult(profile, "caves", levelId, {
        coins: 0,
        stars: 0
      });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }

    const fourth = applyLevelResult(profile, "caves", "caves-4", {
      coins: 0,
      stars: 0
    });
    expect(fourth.gains.beamGained).toBe(true);
    expect(fourth.profile.worlds.caves.beam).toBe(true);
  });

  it("карта пещер показывает 5 уровней, секрет за реликвией", () => {
    const empty = createEmptyProfile();
    const view = getWorldMapView(empty, "caves");

    expect(view.world.id).toBe("caves");
    expect(view.world.biome).toBe("caves");
    expect(view.levels.map(level => level.id)).toEqual([
      "caves-1",
      "caves-2",
      "caves-3",
      "caves-4",
      "caves-secret"
    ]);
    expect(view.levels[0].unlocked).toBe(true);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);

    const afterFirst = applyLevelResult(empty, "caves", "caves-1", {
      coins: 0,
      stars: 1
    }).profile;
    const withRelic = grantRelic(afterFirst, "caves").profile;
    expect(getWorldMapView(withRelic, "caves").levels[4].unlocked).toBe(true);
  });

  it("способность hook выдаётся в snow-2 и без кристалла", () => {
    const result = applyLevelResult(createEmptyProfile(), "snow", "snow-2", {
      coins: 0,
      stars: 0
    });

    expect(result.gains.abilityGained).toBe("hook");
    expect(result.profile.abilities.hook).toBe(true);
    expect(result.profile.abilities.push).toBe(false);
  });

  it("четыре основных снежных уровня дают луч", () => {
    let profile = withWorldBeams(["forest"]);

    for (const levelId of ["snow-1", "snow-2", "snow-3"]) {
      const result = applyLevelResult(profile, "snow", levelId, {
        coins: 0,
        stars: 0
      });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }

    const fourth = applyLevelResult(profile, "snow", "snow-4", {
      coins: 0,
      stars: 0
    });
    expect(fourth.gains.beamGained).toBe(true);
    expect(fourth.profile.worlds.snow.beam).toBe(true);
  });

  it("карта снегов показывает 5 уровней, секрет за реликвией", () => {
    const beams = withWorldBeams(["forest"]);
    const view = getWorldMapView(beams, "snow");

    expect(view.world.id).toBe("snow");
    expect(view.world.biome).toBe("snow");
    expect(view.levels.map(level => level.id)).toEqual([
      "snow-1",
      "snow-2",
      "snow-3",
      "snow-4",
      "snow-secret"
    ]);
    expect(view.levels[0].unlocked).toBe(true);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);

    const afterFirst = applyLevelResult(beams, "snow", "snow-1", {
      coins: 0,
      stars: 1
    }).profile;
    expect(getWorldMapView(afterFirst, "snow").levels[1].unlocked).toBe(true);

    const withRelic = grantRelic(afterFirst, "snow").profile;
    expect(getWorldMapView(withRelic, "snow").levels[4].unlocked).toBe(true);
  });

  it("способность glide выдаётся в sky-2 и без кристалла", () => {
    const result = applyLevelResult(createEmptyProfile(), "sky", "sky-2", {
      coins: 0,
      stars: 0
    });

    expect(result.gains.abilityGained).toBe("glide");
    expect(result.profile.abilities.glide).toBe(true);
    expect(result.profile.abilities.push).toBe(false);
  });

  it("четыре основных небесных уровня дают луч, секрет — за реликвией", () => {
    let profile = withWorldBeams(["caves"]);

    for (const levelId of ["sky-1", "sky-2", "sky-3"]) {
      const result = applyLevelResult(profile, "sky", levelId, {
        coins: 0,
        stars: 0
      });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }

    const fourth = applyLevelResult(profile, "sky", "sky-4", {
      coins: 0,
      stars: 0
    });
    expect(fourth.gains.beamGained).toBe(true);
    expect(fourth.profile.worlds.sky.beam).toBe(true);

    const view = getWorldMapView(withWorldBeams(["caves"]), "sky");
    expect(view.world.biome).toBe("sky");
    expect(view.levels.map(level => level.id)).toEqual([
      "sky-1",
      "sky-2",
      "sky-3",
      "sky-4",
      "sky-secret"
    ]);
    expect(view.levels[0].unlocked).toBe(true);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);
    const afterFirst = applyLevelResult(
      withWorldBeams(["caves"]),
      "sky",
      "sky-1",
      { coins: 0, stars: 1 }
    ).profile;
    expect(getWorldMapView(afterFirst, "sky").levels[1].unlocked).toBe(true);
    expect(
      getWorldMapView(grantRelic(afterFirst, "sky").profile, "sky").levels[4]
        .unlocked
    ).toBe(true);
  });

  it("четыре основных уровня замка дают пятый луч, секрет — за реликвией", () => {
    let profile = withWorldBeams(["forest", "caves", "snow", "sky"]);

    for (const levelId of ["castle-1", "castle-2", "castle-3"]) {
      const result = applyLevelResult(profile, "castle", levelId, {
        coins: 0,
        stars: 0
      });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }

    const fourth = applyLevelResult(profile, "castle", "castle-4", {
      coins: 0,
      stars: 0
    });
    expect(fourth.gains.beamGained).toBe(true);
    expect(fourth.profile.worlds.castle.beam).toBe(true);
    expect(countBeams(fourth.profile)).toBe(5);

    const castleProfile = withWorldBeams(["forest", "caves", "snow", "sky"]);
    const view = getWorldMapView(castleProfile, "castle");
    expect(view.world.biome).toBe("castle");
    expect(view.levels.map(level => level.id)).toEqual([
      "castle-1",
      "castle-2",
      "castle-3",
      "castle-4",
      "castle-secret"
    ]);
    expect(view.levels[0].unlocked).toBe(true);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);
    const afterFirst = applyLevelResult(castleProfile, "castle", "castle-1", {
      coins: 0,
      stars: 1
    }).profile;
    expect(getWorldMapView(afterFirst, "castle").levels[1].unlocked).toBe(true);
    expect(
      getWorldMapView(grantRelic(afterFirst, "castle").profile, "castle").levels[4]
        .unlocked
    ).toBe(true);
  });

  it("Смотритель говорит о замке с 4 лучами и о финале с 5", () => {
    const fourth = talkToKeeper(withBeams(4));
    expect(fourth.line).toEqual({
      id: "castleOpen",
      stage: 2,
      text: KEEPER_LINES.castleOpen
    });
    expect(fourth.profile.story.keeperStage).toBe(2);
    expect(fourth.profile.story.seen).toContain("castleOpen");

    const fifth = talkToKeeper(withBeams(5));
    expect(fifth.line).toEqual({
      id: "finale",
      stage: 3,
      text: KEEPER_LINES.finale
    });
    expect(fifth.profile.story.keeperStage).toBe(3);
    expect(fifth.profile.story.seen.filter(id => id === "finale")).toHaveLength(1);

    const again = talkToKeeper(fifth.profile);
    expect(again.line.id).toBe("finale");
    expect(again.profile.story.seen.filter(id => id === "finale")).toHaveLength(1);
  });

  it("Грозовой край открывается после луча замка, даёт шестой луч и секрет за реликвией", () => {
    expect(isWorldUnlocked(withBeams(4), findWorld("storm"))).toBe(false);
    expect(isWorldUnlocked(withBeams(5), findWorld("storm"))).toBe(true);
    expect(
      isWorldUnlocked(withWorldBeams(["castle"]), findWorld("storm"))
    ).toBe(true);
    expect(getMainLevels("storm").map(level => level.id)).toEqual([
      "storm-1",
      "storm-2",
      "storm-3",
      "storm-4"
    ]);
    expect(getWorldLevel("storm", "storm-3").hasRelic).toBe(true);
    expect(getWorldLevel("storm", "storm-4").bossType).toBe("storm");
    expect(getWorldLevel("storm", "storm-4").bossName).toBe("Грозовой страж");
    expect(getWorldLevel("storm", "storm-secret").kind).toBe("secret");

    const view = getWorldMapView(withBeams(5), "storm");
    expect(view.world.id).toBe("storm");
    expect(view.world.biome).toBe("storm");
    expect(view.levels.map(level => level.id)).toEqual([
      "storm-1",
      "storm-2",
      "storm-3",
      "storm-4",
      "storm-secret"
    ]);
    expect(view.levels[0].unlocked).toBe(true);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);

    let profile = withBeams(5);
    for (const levelId of ["storm-1", "storm-2", "storm-3"]) {
      const result = applyLevelResult(profile, "storm", levelId, { coins: 0, stars: 0 });
      profile = result.profile;
      expect(result.gains.beamGained).toBe(false);
    }
    const fourth = applyLevelResult(profile, "storm", "storm-4", { coins: 0, stars: 0 });
    expect(fourth.gains.beamGained).toBe(true);
    expect(countBeams(fourth.profile)).toBe(6);
    const withRelic = grantRelic(fourth.profile, "storm").profile;
    expect(getWorldMapView(withRelic, "storm").levels[4].unlocked).toBe(true);
  });

  it("grantAbility и grantRelic не мутируют вход", () => {
    const empty = createEmptyProfile();

    const unknown = grantAbility(empty, "teleport");
    expect(unknown.gained).toBe(false);
    expect(unknown.profile).toEqual(empty);

    const push = grantAbility(empty, "push");
    expect(push.gained).toBe(true);
    expect(push.profile.abilities.push).toBe(true);
    expect(grantAbility(push.profile, "push").gained).toBe(false);

    const relic = grantRelic(empty, "forest");
    expect(relic.gained).toBe(true);
    expect(relic.profile.worlds.forest.relic).toBe(true);
    expect(grantRelic(relic.profile, "forest").gained).toBe(false);
    expect(grantRelic(empty, "nope").gained).toBe(false);
    expect(empty.worlds.forest).toBeUndefined();
  });

  it("Смотритель говорит по прогрессу и помнит разговоры", () => {
    const start = talkToKeeper(createEmptyProfile());
    expect(start.line).toEqual({ id: "intro", stage: 0, text: KEEPER_LINES.intro });
    expect(start.profile.story.seen).toEqual(["intro"]);
    expect(start.profile.story.keeperStage).toBe(0);

    const again = talkToKeeper(start.profile);
    expect(again.profile.story.seen).toEqual(["intro"]);

    const withBeam = talkToKeeper(completeForestMain(createEmptyProfile()));
    expect(withBeam.line).toEqual({
      id: "forestDone",
      stage: 1,
      text: KEEPER_LINES.forestDone
    });
    expect(withBeam.profile.story.keeperStage).toBe(1);
    expect(withBeam.profile.story.seen).toContain("forestDone");
  });
});

describe("магазин и тюнинг", () => {
  it("покупка списывает монеты и повышает уровень", () => {
    const profile = createEmptyProfile();
    profile.bank = 120;
    const before = JSON.stringify(profile);

    const first = buyUpgrade(profile, "magnet");
    expect(first.ok).toBe(true);
    expect(first.reason).toBeNull();
    expect(first.profile.bank).toBe(0);
    expect(first.profile.upgrades.magnet).toBe(1);
    expect(JSON.stringify(profile)).toBe(before);

    const poor = buyUpgrade(first.profile, "magnet");
    expect(poor.ok).toBe(false);
    expect(poor.reason).toBe("money");
    expect(poor.profile).toEqual(first.profile);

    const rich = createEmptyProfile();
    rich.bank = 360;
    const one = buyUpgrade(rich, "magnet");
    const two = buyUpgrade(one.profile, "magnet");
    expect(two.ok).toBe(true);
    expect(two.profile.bank).toBe(360 - 120 - 240);
    expect(two.profile.upgrades.magnet).toBe(2);

    const maxed = buyUpgrade(two.profile, "magnet");
    expect(maxed.ok).toBe(false);
    expect(maxed.reason).toBe("max");
    expect(maxed.profile).toEqual(two.profile);

    const unknown = buyUpgrade(rich, "nope");
    expect(unknown.ok).toBe(false);
    expect(unknown.reason).toBe("unknown");
    expect(unknown.profile).toEqual(rich);
  });

  it("тюнинг считается по уровням апгрейдов", () => {
    expect(getBigWorldTuning(createEmptyProfile())).toEqual({
      extraLives: 0,
      speedMultiplier: 1,
      jumpMultiplier: 1,
      magnetRadius: 0,
      lightMultiplier: 1
    });

    const full = createEmptyProfile();

    for (const id of Object.keys(full.upgrades)) {
      full.upgrades[id] = 2;
    }

    const tuning = getBigWorldTuning(full);
    expect(tuning.extraLives).toBe(2);
    expect(tuning.speedMultiplier).toBeCloseTo(1.08, 10);
    expect(tuning.jumpMultiplier).toBeCloseTo(1.06, 10);
    expect(tuning.magnetRadius).toBe(48);
    expect(tuning.lightMultiplier).toBeCloseTo(1.6, 10);
  });

  it("витрина магазина показывает уровень, цену и доступность", () => {
    const empty = createEmptyProfile();
    const view = getShopView(empty);

    expect(view).toHaveLength(5);
    expect(view.map(row => row.id)).toEqual([
      "hearts",
      "boots",
      "spring",
      "magnet",
      "lantern"
    ]);

    for (const row of view) {
      expect(row.level).toBe(0);
      expect(row.maxLevel).toBe(2);
      expect(row.isMax).toBe(false);
      expect(row.canBuy).toBe(false);
      expect(row.cost).toBeGreaterThan(0);
      expect(row.name.length).toBeGreaterThan(2);
      expect(row.description.length).toBeGreaterThan(2);
    }

    const start = createEmptyProfile();
    start.bank = 120;
    const cheap = getShopView(start);
    expect(cheap.filter(row => row.canBuy).map(row => row.id)).toEqual(["magnet"]);

    const short = getShopView({ ...start, bank: 100 }).find(
      row => row.id === "magnet"
    );
    expect(short.canBuy).toBe(false);
    expect(short.shortfall).toBe(20);

    const enough = cheap.find(row => row.id === "magnet");
    expect(enough.shortfall).toBe(0);

    const budget = createEmptyProfile();
    budget.bank = 200;
    expect(
      getShopView(budget)
        .filter(row => !row.locked)
        .every(row => row.canBuy && row.shortfall === 0)
    ).toBe(true);

    const lanternRow = view.find(row => row.id === "lantern");
    expect(lanternRow.locked).toBe(true);
    expect(lanternRow.canBuy).toBe(false);
    expect(lanternRow.shortfall).toBe(0);
    expect(lanternRow.unlockHint.length).toBeGreaterThan(5);

    const maxed = createEmptyProfile();

    for (const id of Object.keys(maxed.upgrades)) {
      maxed.upgrades[id] = 2;
    }

    const maxView = getShopView(maxed);
    expect(maxView.every(row => row.isMax && row.cost === null && !row.canBuy)).toBe(true);

    const rich = createEmptyProfile();
    rich.bank = 360;
    const bought = buyUpgrade(rich, "magnet").profile;
    const afterOne = getShopView(bought).find(row => row.id === "magnet");
    expect(afterOne.level).toBe(1);
    expect(afterOne.cost).toBe(240);
    expect(afterOne.canBuy).toBe(true);
    expect(afterOne.shortfall).toBe(0);

    const twice = buyUpgrade(bought, "magnet").profile;
    const afterTwo = getShopView(twice).find(row => row.id === "magnet");
    expect(afterTwo.level).toBe(2);
    expect(afterTwo.isMax).toBe(true);
    expect(afterTwo.cost).toBeNull();
    expect(afterTwo.canBuy).toBe(false);
  });

  it("Фонарик закрыт до тёмного уровня и открывается после него", () => {
    const profile = createEmptyProfile();
    profile.bank = 500;

    const lockedView = getShopView(profile);
    const locked = lockedView.find(row => row.id === "lantern");
    expect(locked.locked).toBe(true);
    expect(locked.canBuy).toBe(false);
    expect(buyUpgrade(profile, "lantern")).toEqual({
      profile,
      ok: false,
      reason: "locked"
    });

    const unlocked = unlockShopFeature(profile, "darkLevel");
    expect(unlocked.gained).toBe(true);
    expect(unlocked.profile.unlocks.darkLevel).toBe(true);
    expect(unlockShopFeature(unlocked.profile, "darkLevel").gained).toBe(false);

    const open = getShopView(unlocked.profile).find(row => row.id === "lantern");
    expect(open.locked).toBe(false);
    expect(open.canBuy).toBe(true);
    expect(open.cost).toBe(90);

    const bought = buyUpgrade(unlocked.profile, "lantern");
    expect(bought.ok).toBe(true);
    expect(bought.profile.bank).toBe(410);
    expect(bought.profile.upgrades.lantern).toBe(1);
  });

  it("карта мира показывает уровни, звёзды и замки", () => {
    const empty = createEmptyProfile();
    const view = getWorldMapView(empty, "forest");

    expect(view.world).toEqual({
      id: "forest",
      name: "Шёпот леса",
      tagline: expect.any(String),
      biome: "forest"
    });
    expect(typeof view.subtitle).toBe("string");
    expect(view.levels.map(level => level.id)).toEqual([
      "forest-1",
      "forest-2",
      "forest-3",
      "forest-4",
      "forest-secret"
    ]);

    const first = view.levels[0];
    expect(first.kind).toBe("main");
    expect(first.unlocked).toBe(true);
    expect(first.cleared).toBe(false);
    expect(first.stars).toBe(0);
    expect(first.note.length).toBeGreaterThan(0);
    expect(view.levels[1].unlocked).toBe(false);
    expect(view.levels[4].unlocked).toBe(false);

    const afterFirst = applyLevelResult(empty, "forest", "forest-1", {
      coins: 5,
      stars: 2
    }).profile;
    const viewAfter = getWorldMapView(afterFirst, "forest");
    expect(viewAfter.levels[0]).toMatchObject({ cleared: true, stars: 2 });
    expect(viewAfter.levels[1].unlocked).toBe(true);
    expect(viewAfter.levels[4].unlocked).toBe(false);

    const withRelic = grantRelic(afterFirst, "forest").profile;
    expect(getWorldMapView(withRelic, "forest").levels[4].unlocked).toBe(true);
    expect(getWorldMapView(empty, "nope")).toBeNull();
  });

  it("applyBigWorldTuning меняет SETTINGS и жизни", () => {
    applySettingsOverrides(null);
    const baseSpeed = SETTINGS.playerMaxSpeed;
    const baseJump = SETTINGS.jumpForce;
    const baseLives = SETTINGS.startLives;
    const profile = createEmptyProfile();

    profile.upgrades.boots = 1;
    profile.upgrades.spring = 1;
    profile.upgrades.hearts = 2;

    applyBigWorldTuning(profile);

    expect(SETTINGS.playerMaxSpeed).toBeCloseTo(baseSpeed * 1.04, 10);
    expect(SETTINGS.jumpForce).toBeCloseTo(baseJump * 1.03, 10);
    expect(state.lives).toBe(Math.min(baseLives + 2, MAX_LIVES));
    expect(state.tuning.speedMultiplier).toBeCloseTo(1.04, 10);

    applySettingsOverrides(null);
    state.tuning = null;
  });
});
