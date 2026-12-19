import { describe, expect, it } from "vitest";
import pack from "../src/data/worlds-pack.json";
import { SHOP_UPGRADES, UPGRADE_BY_ID } from "../src/data/shop.js";
import { SECRET_CLEAR_BONUS, STAR_BONUS } from "../src/game/big-world.js";

function coinsInLevel(id) {
  const rows = pack.levels[id]?.rows || [];
  return rows.join("").split("C").length - 1;
}

function maxBankFor(ids) {
  let total = 0;

  for (const id of ids) {
    total += coinsInLevel(id) + 3 * STAR_BONUS;

    if (id.endsWith("-secret")) {
      total += SECRET_CLEAR_BONUS;
    }
  }

  return total;
}

describe("экономика Большого мира", () => {
  it("цены магазина съедают почти весь максимальный заработок, но всё можно выкупить", () => {
    const ids = Object.keys(pack.levels);
    const totalCost = SHOP_UPGRADES.reduce(
      (sum, upgrade) =>
        sum + upgrade.costs.reduce((costs, cost) => costs + cost, 0),
      0
    );
    const maxBank = maxBankFor(ids);

    expect(ids).toHaveLength(30);
    expect(totalCost).toBe(2160);
    expect(maxBank).toBe(2192);
    expect(totalCost).toBeLessThanOrEqual(maxBank);
    expect(maxBank - totalCost).toBe(32);
  });

  it("после первого мира хватает на один стартовый апгрейд, но не на два", () => {
    const forestBank = maxBankFor([
      "forest-1",
      "forest-2",
      "forest-3",
      "forest-4"
    ]);
    const startCosts = SHOP_UPGRADES.filter(upgrade => !upgrade.requires)
      .map(upgrade => upgrade.costs[0])
      .sort((a, b) => a - b);

    expect(forestBank).toBe(250);
    expect(startCosts).toEqual([120, 150, 160, 200]);
    expect(startCosts[0]).toBeLessThanOrEqual(forestBank);
    expect(startCosts[startCosts.length - 1]).toBeLessThanOrEqual(forestBank);
    expect(startCosts[0] + startCosts[1]).toBeGreaterThan(forestBank);
  });

  it("Фонарик окупается за основной путь Грозового края", () => {
    const lantern = UPGRADE_BY_ID.lantern;
    const stormBank = maxBankFor([
      "storm-1",
      "storm-2",
      "storm-3",
      "storm-4"
    ]);

    expect(stormBank).toBe(276);
    expect(lantern.requires).toBe("darkLevel");
    expect(
      lantern.costs.reduce((sum, cost) => sum + cost, 0)
    ).toBeLessThanOrEqual(stormBank);
  });
});
