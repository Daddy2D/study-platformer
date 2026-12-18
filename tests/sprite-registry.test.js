import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { SPRITES } from "../src/core/sprite-list.js";

describe("реестр спрайтов", () => {
  it("все спрайты указывают на существующие файлы", () => {
    for (const [name, src] of Object.entries(SPRITES)) {
      expect(src.startsWith("sprites/"), name).toBe(true);
      expect(fs.statSync(`public/${src}`).size, name).toBeGreaterThan(50);
    }
  });

  it("содержит спрайты Большого мира", () => {
    for (const key of [
      "switchGold",
      "switchBlue",
      "gateGold",
      "gateBlue",
      "pushBlock",
      "moth",
      "relic",
      "abilityPush",
      "keeper",
      "stall",
      "lanternHub",
      "enemyForest",
      "water",
      "jumper",
      "abilitySwim",
      "caveBoss",
      "anchor",
      "abilityHook",
      "abilityGlide",
      "skyBoss",
      "finalBoss",
      "shooter",
      "torch"
    ]) {
      expect(SPRITES[key], key).toBeTruthy();
    }
  });

  it("старые враги перешли на новые векторные спрайты", () => {
    expect(SPRITES.enemy).toBe("sprites/enemy.svg");
    expect(SPRITES.shooter).toBe("sprites/shooter.svg");
    expect(fs.statSync("public/sprites/player.svg").size).toBeGreaterThan(300);
    for (const key of ["boss", "snowBoss", "castleBoss"]) {
      expect(fs.statSync(`public/${SPRITES[key]}`).size, key).toBeGreaterThan(500);
    }
  });
});
