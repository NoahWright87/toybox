import { add, normalize, perp, scale, sub, vec, type Vec2 } from "../../sim/core/vec";
import type { DropBankDef } from "../../sim/elements/dropTargets";
import type { FlipperDef } from "../../sim/entities/flipper";
import { arc, capsule, polyline, post } from "../../sim/geometry/builders";
import type { Shape } from "../../sim/geometry/shapes";
import type { Material } from "../../sim/physics/types";
import type { TableDef, WallDef } from "../../sim/table";
import { MATERIALS } from "../materials";

/**
 * "Nebula": a tall table (520 × 1500 mm) with the standard pieces.
 *
 *   top      arc, 4 skill-shot rollover lanes (S-T-A-R), 3 pop bumpers
 *   left     orbit lane with a spinner, standups on its inner wall
 *   right    3-target drop bank, upper mini flipper, shooter lane + one-way gate
 *   bottom   slingshots, inlanes/outlanes with rollovers, left outlane kickback
 *   ramp     from a centre mouth, up over the posts, across under the bumpers,
 *            down to the upper flipper's guide. Make it 3× for multiball.
 *
 * Geometry rule: inlane guides end just above the flipper pivots so the ball flows
 * onto the flipper with no notch to get stuck in.
 */

const W = 520;
const H = 1500;
const WALL = 3;
const LANE_X = 482; // shooter lane divider; the playfield spans 0..LANE_X
const MID = LANE_X / 2; // playfield centre line, flippers mirror around it
const DEG = Math.PI / 180;

const pts = (...xy: [number, number][]): Vec2[] => xy.map(([x, y]) => vec(x, y));
const mirror = (p: Vec2): Vec2 => vec(2 * MID - p.x, p.y);

function walls(id: string, shapes: Shape[], material: Material = MATERIALS.wall): WallDef[] {
  return shapes.map((shape, i) => ({ id: `${id}:${i}`, shape, material }));
}

// ── Flippers ────────────────────────────────────────────────────────────────

const FLIPPER_Y = 1385;
const LEFT_PIVOT = vec(156, FLIPPER_Y);
const RIGHT_PIVOT = mirror(LEFT_PIVOT);
const flipperShape = { length: 72, baseRadius: 12, tipRadius: 6, material: MATERIALS.flipper };

const flippers: FlipperDef[] = [
  { id: "flipper:left", side: "left", pivot: LEFT_PIVOT, restAngle: 30 * DEG, upAngle: -28 * DEG, ...flipperShape },
  { id: "flipper:right", side: "right", pivot: RIGHT_PIVOT, restAngle: 150 * DEG, upAngle: 208 * DEG, ...flipperShape },
  {
    id: "flipper:upper",
    side: "right",
    pivot: vec(400, 760),
    length: 55,
    baseRadius: 9,
    tipRadius: 5,
    restAngle: 150 * DEG,
    upAngle: 210 * DEG,
    material: MATERIALS.flipper,
  },
];

/** Where an inlane guide should end: just above the pivot, flush with the flipper's top. */
const aboveFlipper = (pivot: Vec2, baseRadius: number) => vec(pivot.x, pivot.y - baseRadius + WALL + 1);

// ── Lower playfield: inlanes, outlanes, slingshots ──────────────────────────

const leftInlaneGuide = pts([40, 1180], [40, 1310]).concat(aboveFlipper(LEFT_PIVOT, 12));
const leftSling = { a: vec(80, 1190), b: vec(140, 1318), c: vec(80, 1285) };

// ── Shooter lane ────────────────────────────────────────────────────────────

const GATE_LOW = vec(LANE_X, 380);
const GATE_HIGH = vec(W, 340);
/** The side of a gate's line a ball may pass toward: the upward-facing normal. */
const upwardNormal = (a: Vec2, b: Vec2): Vec2 => {
  const n = normalize(perp(sub(b, a)));
  return n.y < 0 ? n : scale(n, -1);
};
const gateUp = upwardNormal(GATE_LOW, GATE_HIGH);

// ── Orbit gate ──────────────────────────────────────────────────────────────
// A ball shot up the orbit passes through. A ball coming round the top arc (every
// strong plunge) lands on it and rolls off into the playfield instead of dropping
// down the orbit into the left outlane.
const ORBIT_GATE_HIGH = vec(0, 262);
const ORBIT_GATE_LOW = vec(58, 292);
// Same at the bottom: shots enter the orbit, but a ball falling back down it rolls off
// into the playfield (toward the left inlane) instead of straight into the outlane.
// The orbit wall stops short of the gate so the gap between them is wider than a
// ball; if they met, the gate and wall would form a V the ball sits in.
const ORBIT_WALL_BOTTOM = 740;
const ORBIT_EXIT_HIGH = vec(0, 760);
const ORBIT_EXIT_LOW = vec(75, 805);

// ── Drop target bank (right side, facing the left flipper) ──────────────────

function dropBank(): DropBankDef {
  const along = normalize(vec(1, 1));
  const start = vec(388, 470);
  const targets = [0, 1, 2].map((i) => {
    const c = add(start, scale(along, i * 30));
    return { a: add(c, scale(along, -11)), b: add(c, scale(along, 11)) };
  });
  return { id: "drop", targets, radius: 4, material: MATERIALS.target, dropMinImpact: 350 };
}
const DROP = dropBank();
/**
 * Backstop right behind the targets (closer than a ball width, so a ball can't get
 * behind them), a roof sloping from the lane divider down to the field, and a skirt
 * below. Together they seal the space between the bank and the divider: without
 * them a ball wedges in that gap (found by the bot's stuck-ball check).
 */
const dropSurround = (() => {
  const back = scale(normalize(vec(1, -1)), 24);
  const first = DROP.targets[0].a;
  const last = DROP.targets[DROP.targets.length - 1].b;
  const backLeft = add(first, back);
  return [
    ...polyline([first, backLeft, add(last, back), last], WALL),
    ...polyline([backLeft, vec(LANE_X, backLeft.y - 20)], WALL),
    ...polyline([last, vec(LANE_X, last.y + 25)], WALL),
  ];
})();

// ── Top lanes ───────────────────────────────────────────────────────────────

const TOP_GUIDES = [150, 205, 260, 315, 370];
const TOP_LANES = TOP_GUIDES.slice(0, -1).map((x, i) => (x + TOP_GUIDES[i + 1]) / 2);
const TOP_LABELS = ["S", "T", "A", "R"];

const LOWER_LANES = [
  { id: "lower:outL", x: 20 },
  { id: "lower:inL", x: 60 },
  { id: "lower:inR", x: 2 * MID - 60 },
  { id: "lower:outR", x: 2 * MID - 20 },
];

export const NEBULA_TABLE: TableDef = {
  id: "nebula",
  width: W,
  height: H,
  walls: [
    ...walls("top", [arc(vec(W / 2, W / 2), W / 2, -180, 180, WALL)]),
    ...walls("left", polyline(pts([0, W / 2], [0, H + 60]), WALL)),
    ...walls("right", polyline(pts([W, W / 2], [W, H]), WALL)),
    ...walls("laneDivider", polyline([GATE_LOW, vec(LANE_X, H)], WALL)),
    ...walls("laneBottom", polyline(pts([LANE_X, H], [W, H]), WALL)),
    { id: "gate:shooter", shape: capsule(GATE_LOW, GATE_HIGH, 2), material: MATERIALS.wall, oneWay: gateUp },
    ...walls("orbitWall", polyline(pts([58, 290], [58, ORBIT_WALL_BOTTOM]), WALL)),
    {
      id: "gate:orbit",
      shape: capsule(ORBIT_GATE_HIGH, ORBIT_GATE_LOW, 2),
      material: MATERIALS.wall,
      oneWay: upwardNormal(ORBIT_GATE_HIGH, ORBIT_GATE_LOW),
    },
    {
      id: "gate:orbitExit",
      shape: capsule(ORBIT_EXIT_HIGH, ORBIT_EXIT_LOW, 2),
      material: MATERIALS.wall,
      oneWay: upwardNormal(ORBIT_EXIT_HIGH, ORBIT_EXIT_LOW),
    },
    ...walls(
      "topGuides",
      TOP_GUIDES.map((x) => capsule(vec(x, 105), vec(x, 165), 4)),
      MATERIALS.rubber,
    ),
    ...walls("dropBackstop", dropSurround),
    ...walls("upperGuide", polyline([vec(LANE_X, 715), aboveFlipper(vec(400, 760), 9)], WALL)),
    ...walls("inlaneLeft", polyline(leftInlaneGuide, WALL)),
    ...walls("inlaneRight", polyline(leftInlaneGuide.map(mirror), WALL)),
    ...walls("posts", [post(vec(160, 690), 9), post(vec(290, 640), 9)], MATERIALS.rubber),
  ],
  flippers,
  plunger: {
    id: "plunger",
    x: (LANE_X + W) / 2,
    width: W - LANE_X - 2 * WALL - 2,
    ledgeY: H - 70,
    faceRise: 3,
    travel: 50,
    material: MATERIALS.plunger,
  },
  bumpers: [vec(210, 255), vec(310, 255), vec(260, 340)].map((center, i) => ({
    id: `bumper:${i}`,
    center,
    radius: 26,
    material: MATERIALS.popBumper,
  })),
  slingshots: [
    { id: "sling:left", ...leftSling },
    { id: "sling:right", a: mirror(leftSling.a), b: mirror(leftSling.b), c: mirror(leftSling.c) },
  ].map((s) => ({ ...s, radius: 4, material: MATERIALS.rubber, kickMaterial: MATERIALS.slingKick })),
  standups: [
    { id: "standup:0", a: vec(68, 470), b: vec(68, 500) },
    { id: "standup:1", a: vec(68, 525), b: vec(68, 555) },
  ].map((s) => ({ ...s, radius: 4, material: MATERIALS.target })),
  dropBanks: [DROP],
  rollovers: [
    ...TOP_LANES.map((x, i) => ({ id: `top:${i}`, shape: capsule(vec(x, 120), vec(x, 150), 3), label: TOP_LABELS[i] })),
    ...LOWER_LANES.map(({ id, x }) => ({ id, shape: capsule(vec(x, 1225), vec(x, 1255), 3) })),
    { id: "shooterExit", shape: capsule(vec(LANE_X + 4, 400), vec(W - 4, 400), 3) },
  ],
  spinners: [{ id: "spinner:orbit", a: vec(4, 620), b: vec(55, 620) }],
  ramps: [
    {
      id: "ramp",
      // The mouth sits where well-timed shots from either flipper cross (found by
      // sweeping flip timing in a headless sim), so the ramp is a skill shot, not luck.
      path: pts([238, 905], [230, 760], [195, 600], [200, 470], [260, 400], [350, 400], [420, 450], [450, 540], [445, 640]),
      halfWidth: 24,
      wallRadius: 3,
      material: MATERIALS.wall,
      gravityScale: 1.4, // TUNE: steeper = needs a harder shot
    },
  ],
  kickbacks: [
    { id: "kickback:left", trigger: capsule(vec(6, 1330), vec(34, 1330), 3), launch: vec(0, -2600), startArmed: true },
  ],
  rules: {
    laneGroups: [
      { id: "top", rollovers: TOP_LANES.map((_, i) => `top:${i}`), laneChange: true },
      { id: "lower", rollovers: LOWER_LANES.map((l) => l.id), laneChange: true },
    ],
    kickbackArmedBy: [{ bankId: "drop", kickbackId: "kickback:left" }],
    shooterExitSensor: "shooterExit",
    skillShotGroup: "top",
    multiball: { rampId: "ramp", rampsToStart: 3, extraBalls: 2 },
  },
};
