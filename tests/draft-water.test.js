import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearEditorDraft,
  getEditorDraft,
  saveEditorDraft
} from "../src/core/storage.js";

const GOOD_ROWS = [
  "..........",
  ".P......X.",
  "GGGGGGGGGG",
  "GGGGGGGGGG"
];

const originalLocalStorage = globalThis.localStorage;
let store;

beforeEach(() => {
  store = new Map();
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  };
});

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

describe("черновик редактора со слоем воды", () => {
  it("сохраняет слой воды и читает его обратно", () => {
    const water = ["~.........", "..........", "..........", ".........."];

    expect(saveEditorDraft({ name: "С водой", rows: GOOD_ROWS, water })).toBe(true);

    const draft = getEditorDraft();

    expect(draft.rows).toEqual(GOOD_ROWS);
    expect(draft.water).toEqual(water);
  });

  it("мигрирует старый черновик с ~ в rows", () => {
    saveEditorDraft({
      name: "Старый",
      rows: ["..........", ".P~.....X.", "GGGGGGGGGG", "GGGGGGGGGG"]
    });

    const draft = getEditorDraft();

    expect(draft.rows[1]).toBe(".P......X.");
    expect(draft.water[1]).toBe("..~.......");
  });

  it("старый черновик без воды получает пустой слой", () => {
    store.set(
      "platformer.editorDraft.v1",
      JSON.stringify({ name: "Без воды", rows: GOOD_ROWS })
    );

    const draft = getEditorDraft();

    expect(draft.water.every(row => /^\.+$/.test(row))).toBe(true);
  });

  it("сохраняет флаги способностей в черновике", () => {
    saveEditorDraft({
      name: "Без крюка",
      rows: GOOD_ROWS,
      abilities: { push: false, hook: false }
    });

    expect(getEditorDraft().abilities).toEqual({
      push: false,
      swim: true,
      hook: false,
      glide: true
    });

    clearEditorDraft();
    saveEditorDraft({ name: "Обычный", rows: GOOD_ROWS });
    expect(getEditorDraft().abilities).toEqual({
      push: true,
      swim: true,
      hook: true,
      glide: true
    });
  });

  it("очищает черновик", () => {
    saveEditorDraft({ rows: GOOD_ROWS });
    expect(getEditorDraft()).not.toBeNull();
    clearEditorDraft();
    expect(getEditorDraft()).toBeNull();
  });
});
