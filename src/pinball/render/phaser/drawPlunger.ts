import type * as Phaser from "phaser";
import type { PlungerState } from "../../sim/entities/plunger";
import { PALETTE } from "./palette";

const HOUSING_DEPTH = 20; // mm of rod visible below full pull

/** Redraw the plunger rod, spring and face at its current offset. */
export function drawPlunger(g: Phaser.GameObjects.Graphics, plunger: PlungerState): void {
  const { def, offset } = plunger;
  const faceY = def.ledgeY - def.faceRise + offset;
  const bottom = def.ledgeY + def.travel + HOUSING_DEPTH;
  const rodWidth = def.width * 0.35;

  g.clear();
  g.fillStyle(PALETTE.plungerRod).fillRect(def.x - rodWidth / 2, faceY, rodWidth, bottom - faceY);

  // Spring: a zigzag that compresses as the plunger is pulled.
  const coils = 7;
  const top = faceY + 8;
  const step = (bottom - top) / coils;
  g.lineStyle(2, PALETTE.spring);
  g.beginPath();
  g.moveTo(def.x - def.width * 0.4, top);
  for (let i = 0; i < coils; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    g.lineTo(def.x + side * def.width * 0.4, top + step * (i + 0.5));
  }
  g.strokePath();

  g.fillStyle(PALETTE.plungerCap).fillRoundedRect(def.x - def.width / 2, faceY - 2, def.width, 8, 2);
}
