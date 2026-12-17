import { describe, expect, it } from "vitest";
import { generateMusic, MUSIC_MOODS } from "../src/core/music.js";

describe("генератор музыки", () => {
  it("один seed и настроение дают одинаковый трек", () => {
    const first = generateMusic({ seed: 42, mood: "calm", tempo: 90 });
    const second = generateMusic({ seed: 42, mood: "calm", tempo: 90 });

    expect(second).toEqual(first);
  });

  it("разные seed дают разные треки", () => {
    const first = generateMusic({ seed: 42, mood: "cheerful", tempo: 120 });
    const second = generateMusic({ seed: 43, mood: "cheerful", tempo: 120 });

    expect(second).not.toEqual(first);
  });

  it("собирает 32 шага и держит темп в границах", () => {
    const slow = generateMusic({ seed: 7, mood: "tense", tempo: 1 });
    const fast = generateMusic({ seed: 7, mood: "tense", tempo: 999 });

    expect(slow.steps).toHaveLength(32);
    expect(slow.tempo).toBe(60);
    expect(fast.tempo).toBe(180);
  });

  it("для каждого настроения есть мелодия", () => {
    for (const mood of MUSIC_MOODS) {
      const track = generateMusic({ seed: 1, mood: mood.id, tempo: 100 });
      const leadNotes = track.steps.filter(step => step.lead);

      expect(leadNotes.length, mood.id).toBeGreaterThan(0);
    }
  });

  it("есть настроения леса, пещер и Перекрёстка", () => {
    const ids = MUSIC_MOODS.map(mood => mood.id);

    expect(ids).toContain("forest");
    expect(ids).toContain("caves");
    expect(ids).toContain("hub");
    expect(MUSIC_MOODS.find(mood => mood.id === "hub").label).toBe("Перекрёсток");
    expect(MUSIC_MOODS.find(mood => mood.id === "caves").label).toBe("Пещеры");

    const first = generateMusic({ seed: 42, mood: "forest", tempo: 96 });
    const second = generateMusic({ seed: 42, mood: "forest", tempo: 96 });
    expect(first.steps).toHaveLength(32);
    expect(second).toEqual(first);

    const cavesFirst = generateMusic({ seed: 42, mood: "caves", tempo: 84 });
    const cavesSecond = generateMusic({ seed: 42, mood: "caves", tempo: 84 });
    expect(cavesFirst.steps).toHaveLength(32);
    expect(cavesSecond).toEqual(cavesFirst);

    expect(ids).toContain("snow");
    expect(MUSIC_MOODS.find(mood => mood.id === "snow").label).toBe("Снега");
    const snowFirst = generateMusic({ seed: 42, mood: "snow", tempo: 92 });
    const snowSecond = generateMusic({ seed: 42, mood: "snow", tempo: 92 });
    expect(snowFirst.steps).toHaveLength(32);
    expect(snowSecond).toEqual(snowFirst);
  });

  it("ноты остаются в слышимом диапазоне", () => {
    const track = generateMusic({ seed: 5, mood: "boss", tempo: 140 });

    for (const step of track.steps) {
      for (const frequency of [step.lead, step.bass, ...(step.pad || [])]) {
        if (frequency) {
          expect(frequency).toBeGreaterThan(50);
          expect(frequency).toBeLessThan(2000);
        }
      }
    }
  });

  it("есть небесное настроение", () => {
    expect(MUSIC_MOODS.find(mood => mood.id === "sky").label).toBe("Небо");
    const first = generateMusic({ seed: 42, mood: "sky", tempo: 100 });
    const second = generateMusic({ seed: 42, mood: "sky", tempo: 100 });

    expect(first.steps).toHaveLength(32);
    expect(second).toEqual(first);
  });

  it("есть замковое настроение", () => {
    expect(MUSIC_MOODS.find(mood => mood.id === "castle").label).toBe("Замок");
    const first = generateMusic({ seed: 42, mood: "castle", tempo: 88 });
    const second = generateMusic({ seed: 42, mood: "castle", tempo: 88 });

    expect(first.steps).toHaveLength(32);
    expect(second).toEqual(first);
  });
});
