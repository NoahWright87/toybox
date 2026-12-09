import { add, fromAngle, length, normalize, perp, scale, sub, vec, type Vec2 } from "../sim/core/vec";
import type { DropBankDef } from "../sim/elements/dropTargets";
import type { KickbackDef } from "../sim/elements/kickback";
import type { RampDef } from "../sim/elements/ramp";
import type { PopBumperDef, RolloverDef, SlingshotDef, StandupDef } from "../sim/elements/simpleElements";
import type { SpinnerDef } from "../sim/elements/spinner";
import type { FlipperDef } from "../sim/entities/flipper";
import { arc, capsule, polyline, post, splinePoints } from "../sim/geometry/builders";
import type { Material } from "../sim/physics/types";
import type { LaneGroupDef } from "../sim/rules/config";
import type { TableDef, WallDef } from "../sim/table";
import type { DocItem, DocPoint, TableDoc, WallMaterial } from "./doc";

/** Materials and fixed sizes the compiler needs; supplied by content/. */
export interface TableLibrary {
  readonly walls: Record<WallMaterial, Material>;
  readonly post: Material;
  readonly popBumper: Material;
  readonly slingRubber: Material;
  readonly slingKick: Material;
  readonly target: Material;
  readonly flipper: Material;
  readonly plunger: Material;
  readonly dropMinImpact: number;
}

const DEG = Math.PI / 180;
/** Curves are laid down as short straight pieces this long (mm). */
export const CURVE_STEP = 8;
export const SENSOR_RADIUS = 3;
export const ELEMENT_RADIUS = 4;
export const RAMP_RAIL_RADIUS = 3;
const DROP_GAP = 8;
const PLUNGER_FACE_RISE = 3;

export const toVec = (p: DocPoint): Vec2 => vec(p.x, p.y);

/**
 * The points a path actually follows: straight between corners and the two ends,
 * smooth Catmull-Rom curves through every other point.
 */
export function pathPoints(points: readonly DocPoint[], step = CURVE_STEP): Vec2[] {
  if (points.length < 2) return points.map(toVec);
  const breaks = points.map((p, i) => i === 0 || i === points.length - 1 || p.corner === true);
  const out: Vec2[] = [toVec(points[0])];
  let start = 0;
  for (let i = 1; i < points.length; i++) {
    if (!breaks[i]) continue;
    const run = points.slice(start, i + 1).map(toVec);
    // Two points with nothing between them is a straight run: one segment, not many.
    out.push(...(run.length === 2 ? [run[1]] : splinePoints(run, step).slice(1)));
    start = i;
  }
  return out;
}

/** The normal pointing to one side of a segment, as seen walking from its first point. */
function sideNormal(points: readonly Vec2[], side: "left" | "right"): Vec2 {
  const dir = normalize(sub(points[1], points[0]));
  const left = vec(dir.y, -dir.x); // y is down, so this is the walker's left
  return side === "left" ? left : scale(left, -1);
}

/** A capsule centred at (x, y), `len` long, pointing at `angleDeg`. */
export function centredCapsule(x: number, y: number, len: number, angleDeg: number, r: number) {
  const half = scale(fromAngle(angleDeg * DEG), len / 2);
  const c = vec(x, y);
  return capsule(sub(c, half), add(c, half), r);
}

/** Turn a table document into the sim's TableDef. Call `validateTable` first. */
export function compileTable(doc: TableDoc, lib: TableLibrary): TableDef {
  const walls: WallDef[] = [];
  const flippers: FlipperDef[] = [];
  const bumpers: PopBumperDef[] = [];
  const slingshots: SlingshotDef[] = [];
  const standups: StandupDef[] = [];
  const dropBanks: DropBankDef[] = [];
  const rollovers: RolloverDef[] = [];
  const spinners: SpinnerDef[] = [];
  const kickbacks: KickbackDef[] = [];
  const ramps: RampDef[] = [];

  const addItem = (item: DocItem) => {
    switch (item.kind) {
      case "wall": {
        const path = pathPoints(item.points);
        polyline(path, item.radius).forEach((shape, i) =>
          walls.push({
            id: `${item.id}:${i}`,
            shape,
            material: lib.walls[item.material],
            // Each piece of a curved gate faces its own way.
            oneWay: item.oneWay ? sideNormal([shape.a, shape.b], item.oneWay) : undefined,
          }),
        );
        return;
      }
      case "arc":
        walls.push({
          id: `${item.id}:0`,
          shape: arc(vec(item.cx, item.cy), item.r, item.startDeg, item.sweepDeg, item.radius),
          material: lib.walls[item.material],
        });
        return;
      case "post":
        walls.push({ id: item.id, shape: post(vec(item.x, item.y), item.r), material: lib.post });
        return;
      case "bumper":
        bumpers.push({ id: item.id, center: vec(item.x, item.y), radius: item.r, material: lib.popBumper });
        return;
      case "slingshot":
        slingshots.push({
          id: item.id,
          a: toVec(item.a),
          b: toVec(item.b),
          c: toVec(item.c),
          radius: ELEMENT_RADIUS,
          material: lib.slingRubber,
          kickMaterial: lib.slingKick,
        });
        return;
      case "standup":
        standups.push({ id: item.id, a: toVec(item.a), b: toVec(item.b), radius: ELEMENT_RADIUS, material: lib.target });
        return;
      case "dropBank":
        dropBanks.push(dropBank(item.id, toVec(item.a), toVec(item.b), item.count, lib));
        return;
      case "rollover":
        rollovers.push({
          id: item.id,
          shape: centredCapsule(item.x, item.y, item.length, item.angleDeg, SENSOR_RADIUS),
          label: item.label,
        });
        return;
      case "spinner":
        spinners.push({ id: item.id, a: toVec(item.a), b: toVec(item.b) });
        return;
      case "kickback":
        kickbacks.push({
          id: item.id,
          trigger: centredCapsule(item.x, item.y, item.width, 0, SENSOR_RADIUS),
          launch: vec(0, -item.launchSpeed),
          startArmed: item.armedAtStart,
        });
        return;
      case "flipper":
        flippers.push({
          id: item.id,
          side: item.side,
          pivot: vec(item.x, item.y),
          length: item.length,
          baseRadius: item.baseRadius,
          tipRadius: item.tipRadius,
          restAngle: item.restDeg * DEG,
          upAngle: item.upDeg * DEG,
          material: lib.flipper,
        });
        return;
      case "ramp":
        ramps.push({
          id: item.id,
          path: item.points.map(toVec), // the ramp smooths its own centre line
          halfWidth: item.width / 2,
          wallRadius: RAMP_RAIL_RADIUS,
          material: lib.walls.wall,
          gravityScale: item.steepness,
        });
        return;
    }
  };
  doc.items.forEach(addItem);

  const p = doc.plunger;
  return {
    id: doc.id,
    width: doc.width,
    height: doc.height,
    walls,
    flippers,
    plunger: {
      id: "plunger",
      x: p.x,
      width: p.width,
      ledgeY: p.ledgeY,
      faceRise: PLUNGER_FACE_RISE,
      travel: p.travel,
      material: lib.plunger,
    },
    bumpers,
    slingshots,
    standups,
    dropBanks,
    rollovers,
    spinners,
    kickbacks,
    ramps,
    rules: {
      laneGroups: laneGroups(doc),
      kickbackArmedBy: doc.rules.kickbackArmedBy,
      shooterExitSensor: doc.rules.shooterExit,
      skillShotGroup: doc.rules.skillShotGroup,
      multiball: doc.rules.multiball,
    },
  };
}

/** Targets share the bank line evenly, with a small gap between neighbours. */
export function dropTargetSegments(a: Vec2, b: Vec2, count: number): { a: Vec2; b: Vec2 }[] {
  const along = sub(b, a);
  const dir = normalize(along);
  const slot = length(along) / count;
  const half = Math.max(2, (slot - DROP_GAP) / 2);
  return Array.from({ length: count }, (_, i) => {
    const c = add(a, scale(dir, slot * (i + 0.5)));
    return { a: sub(c, scale(dir, half)), b: add(c, scale(dir, half)) };
  });
}

function dropBank(id: string, a: Vec2, b: Vec2, count: number, lib: TableLibrary): DropBankDef {
  const targets = dropTargetSegments(a, b, count);
  return { id, targets, radius: ELEMENT_RADIUS, material: lib.target, dropMinImpact: lib.dropMinImpact };
}

/** Lane groups in document order of their rollovers. */
function laneGroups(doc: TableDoc): LaneGroupDef[] {
  return doc.rules.groups.map((g) => ({
    id: g.id,
    laneChange: g.laneChange,
    rollovers: doc.items.filter((i) => i.kind === "rollover" && i.group === g.id).map((i) => i.id),
  }));
}

/** Unit normal of a segment (exported for the editor's gate arrows). */
export const segmentNormal = (a: Vec2, b: Vec2): Vec2 => normalize(perp(sub(b, a)));
