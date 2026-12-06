import * as Phaser from "phaser";
import type { FlipperDef } from "../../sim/entities/flipper";
import { PALETTE } from "./palette";

/**
 * Procedural stand-ins for the art listed in content/assets.ts. Textures are drawn
 * at TEXELS_PER_MM and displayed at 1 / TEXELS_PER_MM scale, so they stay crisp
 * when the camera zooms in.
 */
export const TEXELS_PER_MM = 4;

function draw(scene: Phaser.Scene, key: string, w: number, h: number, paint: (g: Phaser.GameObjects.Graphics) => void) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  paint(g);
  g.generateTexture(key, Math.ceil(w), Math.ceil(h));
  g.destroy();
}

export function ballTexture(scene: Phaser.Scene, radiusMm: number): string {
  const key = `ball:${radiusMm}`;
  const r = radiusMm * TEXELS_PER_MM;
  draw(scene, key, r * 2, r * 2, (g) => {
    g.fillStyle(PALETTE.steelDark).fillCircle(r, r, r);
    g.fillStyle(PALETTE.steelMid).fillCircle(r * 0.88, r * 0.88, r * 0.82);
    g.fillStyle(0xd0d6dc).fillCircle(r * 0.75, r * 0.75, r * 0.5);
    g.fillStyle(PALETTE.steelLight).fillCircle(r * 0.65, r * 0.62, r * 0.22);
  });
  return key;
}

/** Flipper texture, pointing right, with the pivot centred at the image's origin. */
export function flipperTexture(scene: Phaser.Scene, def: FlipperDef): { key: string; originX: number } {
  const { length, baseRadius: rb, tipRadius: rt } = def;
  const key = `flipper:${length}:${rb}:${rt}`;
  const s = TEXELS_PER_MM;
  const w = (rb + length + rt) * s;
  const h = rb * 2 * s;
  const hull = (g: Phaser.GameObjects.Graphics, inset: number, color: number) => {
    const cy = rb * s;
    const px = rb * s;
    const tx = (rb + length) * s;
    const br = (rb - inset) * s;
    const tr = (rt - inset) * s;
    g.fillStyle(color);
    g.fillCircle(px, cy, br);
    g.fillCircle(tx, cy, tr);
    g.beginPath();
    g.moveTo(px, cy - br);
    g.lineTo(tx, cy - tr);
    g.lineTo(tx, cy + tr);
    g.lineTo(px, cy + br);
    g.closePath();
    g.fillPath();
  };
  draw(scene, key, w, h, (g) => {
    hull(g, 0, PALETTE.flipperRubber);
    hull(g, 2.2, PALETTE.flipperBody);
    g.fillStyle(PALETTE.wallShadow).fillCircle(rb * s, rb * s, rb * s * 0.3);
  });
  return { key, originX: rb / (rb + length + rt) };
}

export function postTexture(scene: Phaser.Scene, radiusMm: number): string {
  const key = `post:${radiusMm}`;
  const r = radiusMm * TEXELS_PER_MM;
  draw(scene, key, r * 2, r * 2, (g) => {
    g.fillStyle(PALETTE.rubber).fillCircle(r, r, r);
    g.fillStyle(PALETTE.rubberAccent).fillCircle(r, r, r * 0.55);
    g.fillStyle(0xffcc88).fillCircle(r * 0.85, r * 0.85, r * 0.18);
  });
  return key;
}
