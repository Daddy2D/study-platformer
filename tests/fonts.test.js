import fs from "node:fs";
import { describe, expect, it } from "vitest";

const FONT_FILES = [
  "src/assets/fonts/nunito-cyrillic.woff2",
  "src/assets/fonts/nunito-latin.woff2",
  "src/assets/fonts/unbounded-cyrillic.woff2",
  "src/assets/fonts/unbounded-latin.woff2"
];

describe("шрифты проекта", () => {
  it("лежат в проекте и не пустые", () => {
    for (const file of FONT_FILES) {
      expect(fs.statSync(file).size, file).toBeGreaterThan(1000);
    }
  });

  it("подключают кириллицу и латиницу для обоих семейств", () => {
    const css = fs.readFileSync("src/styles/fonts.css", "utf8");

    expect(css).toContain('font-family: "Nunito"');
    expect(css).toContain('font-family: "Unbounded"');
    expect(css).toContain("U+0301, U+0400-045F");
    expect(css).toContain("U+0000-00FF");
    expect(css).toContain("font-weight: 400 800");
  });

  it("токены ссылаются на Nunito и Unbounded", () => {
    const tokens = fs.readFileSync("docs/design/tokens.css", "utf8");

    expect(tokens).toContain('--font-body: "Nunito"');
    expect(tokens).toContain('--font-display: "Unbounded"');
  });

  it("игровой канвас масштабируется плавно, а не пиксельно", () => {
    const html = fs.readFileSync("index.html", "utf8");
    const canvasJs = fs.readFileSync("src/core/canvas.js", "utf8");

    expect(html).not.toContain("image-rendering: pixelated");
    expect(html).toContain("image-rendering: auto");
    expect(canvasJs).toContain("imageSmoothingEnabled = true");
  });
});
