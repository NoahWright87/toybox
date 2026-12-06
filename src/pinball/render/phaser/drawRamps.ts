import type * as Phaser from "phaser";
import type { RampState } from "../../sim/elements/ramp";
import { PALETTE } from "./palette";

/** Depths: ramps float above playfield balls, and balls riding a ramp float above it. */
export const DEPTH = {
  elements: 5,
  flippers: 6,
  playfieldBall: 7,
  ramp: 8,
  rampBall: 9,
} as const;

/** A ball riding a ramp is drawn a little larger, as if closer to the glass. */
export const RAMP_BALL_SCALE = 1.15;

/** Draw each ramp once: a translucent track with metal rails on top. */
export function drawRamps(scene: Phaser.Scene, ramps: readonly RampState[]): void {
  const g = scene.add.graphics().setDepth(DEPTH.ramp);
  for (const ramp of ramps) {
    const outline = [...ramp.leftRail, ...[...ramp.rightRail].reverse()];
    g.fillStyle(PALETTE.rampBed, 0.35);
    g.beginPath();
    g.moveTo(outline[0].x, outline[0].y);
    for (const p of outline.slice(1)) g.lineTo(p.x, p.y);
    g.closePath();
    g.fillPath();
    for (const rail of [ramp.leftRail, ramp.rightRail]) {
      g.lineStyle(ramp.def.wallRadius * 2, PALETTE.rampRail);
      g.beginPath();
      g.moveTo(rail[0].x, rail[0].y);
      for (const p of rail.slice(1)) g.lineTo(p.x, p.y);
      g.strokePath();
    }
  }
}
