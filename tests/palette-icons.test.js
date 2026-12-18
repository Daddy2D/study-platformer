import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { PALETTE_ICONS } from "../src/editor/palette-icons.js";

describe("иконки палитры", () => {
  it("ссылаются на существующие спрайты", () => {
    for (const [char, icon] of Object.entries(PALETTE_ICONS)) {
      expect(fs.statSync(`public/${icon.src}`).size, char).toBeGreaterThan(50);
    }
  });

  it("покрывают все клетки, кроме пустой", () => {
    expect(Object.keys(PALETTE_ICONS)).toHaveLength(41);
    for (const char of ["U", "J", "Q", "I", "Y", "^", "*", "1", "2", "3", "4", "~", "%", "A", "&", "=", "+", "?", "!", ">", "t"]) {
      expect(PALETTE_ICONS[char], char).toBeTruthy();
    }
  });
});
