import * as Phaser from "phaser";
import { Rng } from "../../sim/core/rng";
import type { ArcShape, CapsuleShape } from "../../sim/geometry/shapes";
import type { TableDef } from "../../sim/table";
import { PALETTE } from "./palette";
import { postTexture, TEXELS_PER_MM } from "./placeholderTextures";

/** Draw everything on the table that never moves: playfield, walls, posts. */
export function drawStaticTable(scene: Phaser.Scene, table: TableDef): void {
  drawPlayfield(scene.add.graphics(), table);
  const walls = scene.add.graphics();
  const capsules: CapsuleShape[] = [];
  const arcs: ArcShape[] = [];
  for (const wall of table.walls) {
    const shape = wall.shape;
    if (shape.kind === "capsule" && isPoint(shape)) {
      scene.add.image(shape.a.x, shape.a.y, postTexture(scene, shape.ra)).setScale(1 / TEXELS_PER_MM);
    } else if (shape.kind === "capsule" && wall.oneWay) {
      walls.lineStyle(shape.ra * 2, PALETTE.gate).lineBetween(shape.a.x, shape.a.y, shape.b.x, shape.b.y);
    } else if (shape.kind === "capsule") {
      capsules.push(shape);
    } else {
      arcs.push(shape);
    }
  }
  // Every shadow before any highlight: a curved wall is many short pieces, and
  // drawing piece by piece would let each shadow cover its neighbour's highlight.
  for (const [extra, color] of BEVEL) {
    for (const c of capsules) drawCapsule(walls, c, extra, color);
    for (const a of arcs) drawArc(walls, a, extra, color);
  }
}

/** Shadow then light: a bevelled Win95 look. */
const BEVEL = [
  [1.5, PALETTE.wallShadow],
  [0, PALETTE.wallLight],
] as const;

const isPoint = (c: CapsuleShape) => c.a.x === c.b.x && c.a.y === c.b.y;

function drawPlayfield(g: Phaser.GameObjects.Graphics, table: TableDef): void {
  g.fillStyle(PALETTE.playfield).fillRect(0, 0, table.width, table.height);
  g.lineStyle(1, PALETTE.playfieldGrid, 0.6);
  for (let x = 0; x <= table.width; x += 40) g.lineBetween(x, 0, x, table.height);
  for (let y = 0; y <= table.height; y += 40) g.lineBetween(0, y, table.width, y);
  const rng = new Rng(table.id.length * 7919);
  for (let i = 0; i < table.width * table.height * 0.0004; i++) {
    g.fillStyle(PALETTE.star, rng.range(0.3, 0.9));
    g.fillCircle(rng.range(0, table.width), rng.range(0, table.height), rng.range(0.6, 1.8));
  }
}

function drawCapsule(g: Phaser.GameObjects.Graphics, c: CapsuleShape, extra: number, color: number): void {
  const r = Math.max(c.ra, c.rb) + extra;
  g.lineStyle(r * 2, color);
  g.lineBetween(c.a.x, c.a.y, c.b.x, c.b.y);
  g.fillStyle(color);
  g.fillCircle(c.a.x, c.a.y, c.ra + extra);
  g.fillCircle(c.b.x, c.b.y, c.rb + extra);
}

function drawArc(g: Phaser.GameObjects.Graphics, a: ArcShape, extra: number, color: number): void {
  g.lineStyle((a.thickness + extra) * 2, color);
  g.beginPath();
  g.arc(a.center.x, a.center.y, a.radius, a.start, a.start + a.sweep, false);
  g.strokePath();
}
