import type { TableDoc } from "../../table/doc";

/**
 * The editor's "New table" template: outer walls with a round top, a shooter lane
 * with a one-way exit gate, and two flippers fed by guides with no outlanes. Every
 * other piece is the player's to add.
 */
const W = 520;
const H = 1400;
const LANE_X = 482;
const FLIPPER_Y = 1290;

export const BLANK_DOC: TableDoc = {
  format: "toybox-pinball-table",
  version: 1,
  id: "untitled",
  name: "Untitled",
  width: W,
  height: H,
  plunger: { x: (LANE_X + W) / 2, width: W - LANE_X - 8, ledgeY: H - 70, travel: 50 },
  items: [
    { kind: "arc", id: "top", cx: W / 2, cy: W / 2, r: W / 2, startDeg: -180, sweepDeg: 180, radius: 3, material: "wall" },
    { kind: "wall", id: "left", points: [{ x: 0, y: W / 2, corner: true }, { x: 0, y: 1150, corner: true }], radius: 3, material: "wall" },
    { kind: "wall", id: "right", points: [{ x: W, y: W / 2, corner: true }, { x: W, y: H, corner: true }], radius: 3, material: "wall" },
    { kind: "wall", id: "laneDivider", points: [{ x: LANE_X, y: 380, corner: true }, { x: LANE_X, y: H, corner: true }], radius: 3, material: "wall" },
    { kind: "wall", id: "laneBottom", points: [{ x: LANE_X, y: H, corner: true }, { x: W, y: H, corner: true }], radius: 3, material: "wall" },
    {
      kind: "wall",
      id: "gate:shooter",
      points: [{ x: LANE_X, y: 380, corner: true }, { x: W, y: 340, corner: true }],
      radius: 2,
      material: "wall",
      oneWay: "left",
    },
    // Guides from the side walls straight onto each flipper: no outlanes to drain down.
    {
      kind: "wall",
      id: "guideLeft",
      points: [{ x: 0, y: 1150, corner: true }, { x: 156, y: FLIPPER_Y - 8, corner: true }],
      radius: 3,
      material: "wall",
    },
    {
      kind: "wall",
      id: "guideRight",
      points: [{ x: LANE_X, y: 1150, corner: true }, { x: 326, y: FLIPPER_Y - 8, corner: true }],
      radius: 3,
      material: "wall",
    },
    { kind: "rollover", id: "shooterExit", x: (LANE_X + W) / 2, y: 400, length: 30, angleDeg: 0 },
    { kind: "flipper", id: "flipper:left", side: "left", x: 156, y: FLIPPER_Y, length: 72, baseRadius: 12, tipRadius: 6, restDeg: 30, upDeg: -28 },
    { kind: "flipper", id: "flipper:right", side: "right", x: 326, y: FLIPPER_Y, length: 72, baseRadius: 12, tipRadius: 6, restDeg: 150, upDeg: 208 },
  ],
  rules: { groups: [], shooterExit: "shooterExit", kickbackArmedBy: [] },
};
