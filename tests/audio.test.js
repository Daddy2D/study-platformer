import { afterEach, describe, expect, it } from "vitest";
import {
  getAudioVolumes,
  saveAudioVolumes
} from "../src/core/storage.js";

const originalLocalStorage = globalThis.localStorage;

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

function useStorage(initial) {
  const store = new Map(
    initial ? [["platformer.audio.v1", JSON.stringify(initial)]] : []
  );

  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  };

  return store;
}

describe("громкость звука", () => {
  it("без сохранения отдаёт музыку 25% и эффекты 80%", () => {
    useStorage(null);

    expect(getAudioVolumes()).toEqual({ music: 0.25, sfx: 0.8 });
  });

  it("обрезает сохранённые значения до 0..1", () => {
    useStorage({ music: 2, sfx: -1 });

    expect(getAudioVolumes()).toEqual({ music: 1, sfx: 0 });
  });

  it("сохраняет новые значения", () => {
    const store = useStorage({ music: 0.5, sfx: 0.5 });

    saveAudioVolumes({ music: 0.1, sfx: 0.9 });

    expect(JSON.parse(store.get("platformer.audio.v1"))).toEqual({
      music: 0.1,
      sfx: 0.9
    });
  });
});
