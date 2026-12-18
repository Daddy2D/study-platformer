import { describe, expect, it } from "vitest";
import {
  LIGHTNING,
  createLightningState,
  getLightningBrightness,
  stepLightning
} from "../src/game/lightning.js";

describe("гроза и молнии", () => {
  it("включается только в грозовом мире и сначала ждёт паузу", () => {
    const off = createLightningState(false);
    expect(off.timer).toBe(0);
    expect(stepLightning(off, false).struck).toBe(false);

    const on = createLightningState(true);
    expect(on.timer).toBe(LIGHTNING.firstDelayFrames);

    let current = on;
    let strikeFrame = -1;

    for (let frame = 1; frame <= LIGHTNING.firstDelayFrames + 2; frame++) {
      const next = stepLightning(current, true);
      if (next.struck) {
        strikeFrame = frame;
        expect(next.flash).toBe(LIGHTNING.flashFrames);
        expect(next.timer).toBe(LIGHTNING.periodFrames);
        expect(next.seed).not.toBe(current.seed);
        break;
      }
      current = next;
    }

    expect(strikeFrame).toBe(LIGHTNING.firstDelayFrames);
  });

  it("после вспышки снова ждёт период и не стробит", () => {
    let current = { timer: 1, flash: 0, seed: 7 };
    const first = stepLightning(current, true);
    expect(first.struck).toBe(true);
    expect(first.flash).toBe(LIGHTNING.flashFrames);

    let strikes = 0;
    current = first;

    for (let frame = 0; frame < LIGHTNING.periodFrames - 1; frame++) {
      current = stepLightning(current, true);
      if (current.struck) {
        strikes += 1;
      }
    }

    expect(strikes).toBe(0);
    expect(current.flash).toBe(0);

    const second = stepLightning(current, true);
    expect(second.struck).toBe(true);
  });

  it("яркость вспышки плавно нарастает и гаснет", () => {
    expect(getLightningBrightness(0)).toBe(0);
    expect(getLightningBrightness(-1)).toBe(0);

    const brightest = Math.max(
      ...Array.from({ length: LIGHTNING.flashFrames }, (_, index) =>
        getLightningBrightness(LIGHTNING.flashFrames - 1 - index)
      )
    );
    expect(brightest).toBeGreaterThan(0.9);
    expect(brightest).toBeLessThanOrEqual(1);
    expect(getLightningBrightness(LIGHTNING.flashFrames)).toBe(0);
    expect(getLightningBrightness(1)).toBeLessThan(
      getLightningBrightness(LIGHTNING.flashFrames - 5)
    );
  });
});
