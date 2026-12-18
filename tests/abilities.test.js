import { describe, expect, it } from "vitest";
import { normalizeAbilityFlags } from "../src/data/abilities.js";

const ALL_ON = { push: true, swim: true, hook: true, glide: true };
const ALL_OFF = { push: false, swim: false, hook: false, glide: false };

describe("флаги способностей", () => {
  it("без данных включает все способности по умолчанию", () => {
    expect(normalizeAbilityFlags(undefined)).toEqual(ALL_ON);
    expect(normalizeAbilityFlags(null)).toEqual(ALL_ON);
  });

  it("сохраняет явные false и игнорирует мусор", () => {
    expect(
      normalizeAbilityFlags({ push: false, swim: "нет", лишнее: true })
    ).toEqual({ push: false, swim: true, hook: true, glide: true });
  });

  it("с fallback false включает только явные true", () => {
    expect(normalizeAbilityFlags({ glide: true }, false)).toEqual({
      push: false,
      swim: false,
      hook: false,
      glide: true
    });
    expect(normalizeAbilityFlags(undefined, false)).toEqual(ALL_OFF);
  });
});
