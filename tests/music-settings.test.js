import { afterEach, describe, expect, it } from "vitest";
import {
  getMusicSettings,
  saveMusicSettings
} from "../src/core/storage.js";

const originalLocalStorage = globalThis.localStorage;

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

function useStorage(initial) {
  const store = new Map(
    initial ? [["platformer.music.v1", JSON.stringify(initial)]] : []
  );

  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  };

  return store;
}

describe("настройки музыки", () => {
  it("без сохранения отдаёт спокойный трек", () => {
    useStorage(null);

    expect(getMusicSettings()).toEqual({
      mood: "calm",
      tempo: 96,
      seed: 20261203
    });
  });

  it("чинит неизвестное настроение и темп", () => {
    useStorage({ mood: "хаос", tempo: 500, seed: 12 });

    expect(getMusicSettings()).toEqual({
      mood: "calm",
      tempo: 180,
      seed: 12
    });
  });

  it("сохраняет выбранные значения", () => {
    const store = useStorage({ mood: "calm", tempo: 96, seed: 1 });

    saveMusicSettings({ mood: "boss", tempo: 140, seed: 99 });

    expect(JSON.parse(store.get("platformer.music.v1"))).toEqual({
      mood: "boss",
      tempo: 140,
      seed: 99
    });
  });

  it("принимает лесное настроение", () => {
    useStorage({ mood: "forest", tempo: 96, seed: 1 });

    expect(getMusicSettings()).toEqual({
      mood: "forest",
      tempo: 96,
      seed: 1
    });
  });
});
