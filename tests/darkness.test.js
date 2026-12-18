import { beforeEach, describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import { state } from "../src/core/state.js";
import { TILE_CHARS, parseLevel } from "../src/core/level-format.js";
import { buildPack, parsePack } from "../src/core/level-pack.js";
import { sanitizeLevel, saveEditorDraft, getEditorDraft } from "../src/core/storage.js";
import { createAbilityFlags } from "../src/data/abilities.js";
import { BIOME_KITS } from "../src/game/render/biomes.js";
import { collectLights } from "../src/game/render/lighting.js";
import {
  findNearbyTorch,
  handleInteract,
  resetMechanics,
  resetMechanicsOnRespawn
} from "../src/game/mechanics.js";

const SIMPLE = [
  "..........",
  ".P.....X..",
  "GGGGGGGGGG",
  "GGGGGGGGGG"
];

const memory = new Map();

globalThis.localStorage = {
  getItem: key => (memory.has(key) ? memory.get(key) : null),
  setItem: (key, value) => {
    memory.set(key, String(value));
  },
  removeItem: key => {
    memory.delete(key);
  },
  key: index => Array.from(memory.keys())[index] ?? null,
  get length() {
    return memory.size;
  }
};

beforeEach(() => {
  memory.clear();
});

describe("тьма и факелы: формат и JSON", () => {
  it("факел t добавлен в символы карты", () => {
    expect(TILE_CHARS.has("t")).toBe(true);
    expect(TILE_CHARS.size).toBe(41);
  });

  it("тёмный уровень читается из JSON, старые уровни светлые", () => {
    expect(parseLevel({ rows: SIMPLE }).level.dark).toBe(false);
    expect(parseLevel({ rows: SIMPLE, dark: true }).level.dark).toBe(true);
    expect(parseLevel({ rows: SIMPLE, dark: "да" }).level.dark).toBe(false);
  });

  it("тьма сохраняется в своих уровнях, черновике и паках", () => {
    expect(sanitizeLevel({ rows: SIMPLE, dark: true }).dark).toBe(true);
    expect(sanitizeLevel({ rows: SIMPLE }).dark).toBe(false);

    saveEditorDraft({ name: "Тёмный", rows: SIMPLE, dark: true });
    expect(getEditorDraft().dark).toBe(true);

    const pack = buildPack(
      [{ name: "Тьма", rows: SIMPLE, biome: "grass", updatedAt: 1, dark: true }],
      "Пак"
    );
    expect(pack.levels[0].dark).toBe(true);
    expect(parsePack(pack).pack.levels[0].dark).toBe(true);
  });
});

describe("факелы: свет, поджигание и сброс", () => {
  const PLAYER = { x: 100, y: 100, w: 40, h: 40 };

  beforeEach(() => {
    state.anchors = [];
    state.switches = [];
    state.gates = [];
    state.pushBlocks = [];
    state.abilityPickups = [];
    state.relics = [];
    state.interactPressed = false;
    state.abilities = createAbilityFlags(false);
    state.torches = [
      { x: 120, y: 100, w: 48, h: 48, lit: false },
      { x: 900, y: 900, w: 48, h: 48, lit: false }
    ];
  });

  it("горит только зажжённый факел и светит по радиусу из настроек", () => {
    state.torches[0].lit = true;
    const lights = collectLights(
      {
        player: PLAYER,
        torches: state.torches,
        checkpoints: [],
        exits: [],
        bullets: [],
        abilityPickups: [],
        relics: []
      },
      BIOME_KITS.caves,
      null
    );

    expect(lights).toHaveLength(2);
    expect(lights[1].radius).toBe(SETTINGS.torchLightRadius);
    expect(lights[1].x).toBe(state.torches[0].x + 24);
    expect(lights[1].y).toBe(state.torches[0].y + 24);
    expect(lights[1].color).toBe("#ffbe6b");

    state.torches[0].lit = false;
    const dark = collectLights(
      {
        player: PLAYER,
        torches: state.torches,
        checkpoints: [],
        exits: [],
        bullets: [],
        abilityPickups: [],
        relics: []
      },
      BIOME_KITS.caves,
      null
    );
    expect(dark).toHaveLength(1);
  });

  it("E зажигает и гасит ближайший факел", () => {
    expect(findNearbyTorch(PLAYER)).toBe(state.torches[0]);
    expect(findNearbyTorch({ x: 500, y: 500, w: 40, h: 40 })).toBeNull();

    state.interactPressed = true;
    expect(handleInteract(PLAYER)).toBe(true);
    expect(state.torches[0].lit).toBe(true);
    expect(state.interactPressed).toBe(false);

    state.interactPressed = true;
    expect(handleInteract(PLAYER)).toBe(true);
    expect(state.torches[0].lit).toBe(false);
  });

  it("респаун гасит факелы, полная очистка убирает их", () => {
    state.torches[0].lit = true;
    const torch = state.torches[0];

    resetMechanicsOnRespawn();
    expect(torch.lit).toBe(false);

    resetMechanics();
    expect(state.torches).toEqual([]);
  });
});
