import fs from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { BOSS_SKINS } from "../src/settings-page/boss-preview.js";
import {
  deleteBossProfile,
  getBossProfile,
  saveBossProfile
} from "../src/core/storage.js";

const originalLocalStorage = globalThis.localStorage;

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

function useStorage() {
  const store = new Map();

  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  };

  return store;
}

describe("профиль босса", () => {
  it("возвращает null, если профиля нет", () => {
    useStorage();

    expect(getBossProfile("builtin:5")).toBeNull();
  });

  it("сохраняет тип и имя, обрезая имя", () => {
    useStorage();

    saveBossProfile("builtin:5", {
      type: "snow",
      name: "  Ледяной страж по имени Очень Длинное Имя  "
    });

    const profile = getBossProfile("builtin:5");

    expect(profile.type).toBe("snow");
    expect(profile.name.length).toBe(24);
    expect(profile.name.startsWith("Ледяной страж")).toBe(true);
  });

  it("сохраняет пещерный тип босса", () => {
    useStorage();

    saveBossProfile("custom:cave_1", {
      type: "caves",
      name: "Хранитель глубин"
    });

    expect(getBossProfile("custom:cave_1")).toEqual({
      type: "caves",
      name: "Хранитель глубин"
    });
  });

  it("заменяет неизвестный тип на обычный", () => {
    useStorage();
    saveBossProfile("custom:lvl_1", { type: "дракон", name: "Дракон" });

    expect(getBossProfile("custom:lvl_1")).toEqual({
      type: "default",
      name: "Дракон"
    });
  });

  it("сохраняет небесный тип босса", () => {
    useStorage();
    saveBossProfile("builtin:sky", {
      type: "sky",
      name: "Небесный страж"
    });

    expect(getBossProfile("builtin:sky")).toEqual({
      type: "sky",
      name: "Небесный страж"
    });
  });

  it("сохраняет грозовой тип босса", () => {
    useStorage();
    saveBossProfile("custom:storm_1", { type: "storm", name: "Грозовой страж" });

    expect(getBossProfile("custom:storm_1")).toEqual({
      type: "storm",
      name: "Грозовой страж"
    });
    expect(fs.statSync(`public/${BOSS_SKINS.storm.sprite}`).size).toBeGreaterThan(500);
  });

  it("удаляет профиль", () => {
    useStorage();
    saveBossProfile("builtin:5", { type: "castle", name: "Страж" });
    deleteBossProfile("builtin:5");

    expect(getBossProfile("builtin:5")).toBeNull();
  });

  it("превью настроек знает небесный скин босса", () => {
    expect(BOSS_SKINS.sky).toEqual({
      sprite: "sprites/skyboss.svg",
      color: "#ffd27f",
      name: "НЕБЕСНЫЙ СТРАЖ"
    });
    expect(fs.statSync(`public/${BOSS_SKINS.sky.sprite}`).size).toBeGreaterThan(50);
  });

  it("знает финального Каменного короля", () => {
    useStorage();
    saveBossProfile("builtin:castle-4", {
      type: "king",
      name: "Каменный король"
    });
    expect(getBossProfile("builtin:castle-4")).toEqual({
      type: "king",
      name: "Каменный король"
    });
    expect(BOSS_SKINS.king).toEqual({
      sprite: "sprites/finalboss.svg",
      color: "#e06a45",
      name: "КАМЕННЫЙ КОРОЛЬ"
    });
    expect(fs.statSync(`public/${BOSS_SKINS.king.sprite}`).size).toBeGreaterThan(50);
  });
});
