import { beforeEach, describe, expect, it } from "vitest";
import { state } from "../src/core/state.js";
import {
  advanceDialogue,
  isDialogueOpen,
  openDialogue
} from "../src/game/dialogue.js";

beforeEach(() => {
  state.dialogue = null;
});

describe("диалоги", () => {
  it("открывает диалог и листает строки", () => {
    expect(isDialogueOpen()).toBe(false);

    const dialogue = openDialogue("Смотритель", ["a", "b"], { after: "shop" });

    expect(dialogue).toEqual({
      speaker: "Смотритель",
      lines: ["a", "b"],
      index: 0,
      after: "shop"
    });
    expect(isDialogueOpen()).toBe(true);

    expect(advanceDialogue()).toBeNull();
    expect(state.dialogue.index).toBe(1);
    expect(isDialogueOpen()).toBe(true);

    expect(advanceDialogue()).toEqual({ after: "shop" });
    expect(state.dialogue).toBeNull();
    expect(isDialogueOpen()).toBe(false);
  });

  it("одна строка закрывается одним нажатием", () => {
    openDialogue("Смотритель", ["одна"]);

    expect(advanceDialogue()).toEqual({ after: null });
    expect(state.dialogue).toBeNull();
  });

  it("пустой список не открывает диалог", () => {
    openDialogue("Смотритель", ["старое"]);

    expect(openDialogue("Смотритель", [])).toBeNull();
    expect(state.dialogue).toBeNull();
  });

  it("advanceDialogue без диалога безопасен", () => {
    expect(advanceDialogue()).toEqual({ after: null });
    expect(state.dialogue).toBeNull();
  });
});
