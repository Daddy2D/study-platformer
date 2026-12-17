import { describe, expect, it } from "vitest";
import { getUiPalette } from "../src/core/ui-palette.js";

const MATRICES = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998]
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881]
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039]
  ]
};

function hex(value) {
  const clean = value.replace("#", "");
  return [0, 2, 4].map(index => parseInt(clean.slice(index, index + 2), 16));
}

function toLinear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function fromLinear(value) {
  const v = Math.max(0, Math.min(1, value));
  return Math.round(
    (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255
  );
}

function simulate(rgb, name) {
  const matrix = MATRICES[name];
  const lin = rgb.map(toLinear);
  return matrix.map(row =>
    fromLinear(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])
  );
}

function luminance(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function lab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(a, b) {
  const la = lab(a);
  const lb = lab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

describe("доступность палитр", () => {
  it("текст интерфейса читается с запасом", () => {
    const palette = getUiPalette();

    expect(contrast(hex(palette.fg), hex(palette.bg))).toBeGreaterThanOrEqual(7);
    expect(contrast(hex(palette.fg), hex(palette.surface))).toBeGreaterThanOrEqual(7);
    expect(contrast(hex(palette.fg2), hex(palette.surface))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(palette.muted), hex(palette.surface))).toBeGreaterThanOrEqual(4.5);
  });

  it("герой, враг, монета и опасность различимы при дальтонизме", () => {
    const colors = {
      player: hex("#3aa6ff"),
      enemy: hex("#e6533a"),
      coin: hex("#ffd23d"),
      danger: hex("#e5484d")
    };

    for (const mode of Object.keys(MATRICES)) {
      const simulated = {};
      for (const [name, rgb] of Object.entries(colors)) {
        simulated[name] = simulate(rgb, mode);
      }

      expect(deltaE(simulated.player, simulated.enemy), mode).toBeGreaterThan(40);
      expect(deltaE(simulated.player, simulated.coin), mode).toBeGreaterThan(40);
      expect(deltaE(simulated.player, simulated.danger), mode).toBeGreaterThan(40);
    }
  });
});
