import { vec, type Vec2 } from "../../sim/core/vec";
import { arc, polyline, post } from "../../sim/geometry/builders";
import type { Shape } from "../../sim/geometry/shapes";
import type { Material } from "../../sim/physics/types";
import type { TableDef, WallDef } from "../../sim/table";
import { MATERIALS } from "../materials";

/**
 * A bare practice table for exercising the physics: outer walls, a shooter lane,
 * inlanes/outlanes, two flippers and a few posts. Real tables come in Phase 3.
 */

const W = 508;
const H = 1066;
const WALL = 3; // half-thickness of walls
const LANE_X = 470; // shooter lane divider
const DEG = Math.PI / 180;

const walls = (id: string, shapes: Shape[], material: Material = MATERIALS.wall): WallDef[] =>
  shapes.map((shape, i) => ({ id: `${id}:${i}`, shape, material }));

const pts = (...xy: [number, number][]): Vec2[] => xy.map(([x, y]) => vec(x, y));

export const PRACTICE_TABLE: TableDef = {
  id: "practice",
  width: W,
  height: H,
  walls: [
    ...walls("top", [arc(vec(W / 2, W / 2), W / 2, -180, 180, WALL)]),
    ...walls("left", polyline(pts([0, W / 2], [0, H + 60]), WALL)),
    ...walls("right", polyline(pts([W, W / 2], [W, H]), WALL)),
    ...walls("laneDivider", polyline(pts([LANE_X, 320], [LANE_X, H]), WALL)),
    ...walls("laneBottom", polyline(pts([LANE_X, H], [W, H]), WALL)),
    // Inlane guides end right above each flipper pivot, a hair higher than the
    // flipper's top surface, so the ball rolls smoothly onto the flipper.
    ...walls("inlaneLeft", polyline(pts([40, 760], [40, 880], [150, 940]), WALL)),
    ...walls("inlaneRight", polyline(pts([430, 760], [430, 880], [320, 940]), WALL)),
    ...walls("post", [post(vec(254, 420), 10), post(vec(170, 300), 10), post(vec(338, 300), 10)], MATERIALS.rubber),
  ],
  flippers: [
    {
      id: "flipper:left",
      side: "left",
      pivot: vec(150, 950),
      length: 72,
      baseRadius: 12,
      tipRadius: 6,
      restAngle: 30 * DEG,
      upAngle: -28 * DEG,
      material: MATERIALS.flipper,
    },
    {
      id: "flipper:right",
      side: "right",
      pivot: vec(320, 950),
      length: 72,
      baseRadius: 12,
      tipRadius: 6,
      restAngle: 150 * DEG,
      upAngle: 208 * DEG,
      material: MATERIALS.flipper,
    },
  ],
  plunger: {
    id: "plunger",
    x: (LANE_X + W) / 2,
    width: W - LANE_X - 2 * WALL - 2,
    ledgeY: 1000,
    faceRise: 3,
    travel: 50,
    material: MATERIALS.plunger,
  },
};
