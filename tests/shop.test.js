import { describe, expect, it } from "vitest";
import {
  ABILITIES,
  ABILITY_IDS,
  ABILITY_BY_SYMBOL,
  createAbilityFlags
} from "../src/data/abilities.js";
import { SHOP_UPGRADES, UPGRADE_BY_ID, UPGRADE_IDS } from "../src/data/shop.js";

describe("способности и магазин", () => {
  it("четыре способности с уникальными символами", () => {
    expect(ABILITY_IDS).toEqual(["push", "swim", "hook", "glide"]);
    expect(Object.values(ABILITIES).map(a => a.symbol)).toEqual(["1", "2", "3", "4"]);
    expect(ABILITY_BY_SYMBOL["1"]).toBe("push");
    expect(Object.values(ABILITIES).every(a => a.name.length > 2)).toBe(true);
    expect(Object.values(createAbilityFlags(true)).every(Boolean)).toBe(true);
    expect(Object.values(createAbilityFlags()).every(v => v === false)).toBe(true);
    expect(createAbilityFlags()).not.toBe(createAbilityFlags());
  });

  it("пять апгрейдов, цены по уровням", () => {
    expect(SHOP_UPGRADES).toHaveLength(5);
    expect(UPGRADE_IDS).toEqual(["hearts", "boots", "spring", "magnet", "lantern"]);

    for (const upgrade of SHOP_UPGRADES) {
      expect(upgrade.costs).toHaveLength(upgrade.maxLevel);
      expect(upgrade.maxLevel).toBe(2);
      expect(upgrade.costs[1]).toBeGreaterThan(upgrade.costs[0]);
      expect(upgrade.perLevel).toBeGreaterThan(0);
      expect(UPGRADE_BY_ID[upgrade.id]).toBe(upgrade);
    }

    expect(UPGRADE_BY_ID.hearts.costs).toEqual([200, 400]);
    expect(UPGRADE_BY_ID.boots.costs).toEqual([160, 320]);
    expect(UPGRADE_BY_ID.spring.costs).toEqual([150, 300]);
    expect(UPGRADE_BY_ID.magnet.costs).toEqual([120, 240]);
    expect(UPGRADE_BY_ID.lantern.requires).toBe("darkLevel");
    expect(UPGRADE_BY_ID.lantern.costs).toEqual([90, 180]);
    expect(UPGRADE_BY_ID.magnet.requires).toBeUndefined();
  });
});
