import { describe, expect, it } from "vitest";
import { vec } from "../../sim/core/vec";
import { clampCenterY, fitZoom, followFrame, followTarget, viewTransform } from "../camera";

const CFG = { minVisibleHeight: 600, followRate: 6, sideMargin: 0 };
const TABLE = { width: 500, height: 2000 };

describe("camera", () => {
  it("fits the table width on a narrow phone screen", () => {
    expect(fitZoom(400, 800, 500, CFG)).toBeCloseTo(0.8);
  });

  it("leaves a margin beside the side walls", () => {
    expect(fitZoom(400, 800, 380, { ...CFG, sideMargin: 10 })).toBeCloseTo(1);
  });

  it("doesn't over-zoom on a wide screen", () => {
    // Fitting width would show only 1600/(1600/500) = 500mm of height; cap to 600mm.
    expect(fitZoom(1600, 900, 500, CFG)).toBeCloseTo(1.5);
  });

  it("never shows past the top or bottom of the table", () => {
    expect(clampCenterY(0, 600, 2000)).toBe(300);
    expect(clampCenterY(5000, 600, 2000)).toBe(1700);
    expect(clampCenterY(1000, 600, 2000)).toBe(1000);
    expect(clampCenterY(1000, 3000, 2000)).toBe(1000); // whole table fits
  });

  it("eases toward the ball and arrives eventually", () => {
    const view = { width: 400, height: 480 }; // zoom 0.8 → 600mm visible
    let frame = followFrame(null, vec(250, 1700), view, TABLE, CFG, 1 / 60);
    expect(frame.center.y).toBe(1700);
    frame = followFrame(frame, vec(250, 500), view, TABLE, CFG, 1 / 60);
    expect(frame.center.y).toBeLessThan(1700);
    expect(frame.center.y).toBeGreaterThan(500);
    for (let i = 0; i < 300; i++) frame = followFrame(frame, vec(250, 500), view, TABLE, CFG, 1 / 60);
    expect(frame.center.y).toBeCloseTo(500, 0);
  });

  it("follows the lowest ball", () => {
    expect(followTarget([{ pos: vec(0, 100) }, { pos: vec(0, 900) }])).toEqual(vec(0, 900));
    expect(followTarget([])).toBeNull();
  });

  it("maps world points to screen pixels", () => {
    const frame = { zoom: 2, center: vec(100, 100), viewWidth: 400, viewHeight: 300 };
    expect(viewTransform(frame).worldToScreen(vec(110, 90))).toEqual({ x: 220, y: 130 });
  });
});
