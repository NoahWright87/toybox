import { add, dot, fromAngle, length, normalize, perp, scale, sub, vec, type Vec2 } from "../core/vec";
import type { ArcShape, CapsuleShape, Shape, SurfaceSample } from "./shapes";

const EPS = 1e-9;
const TWO_PI = Math.PI * 2;

export function distanceToShape(shape: Shape, p: Vec2): SurfaceSample {
  return shape.kind === "capsule" ? distanceToCapsule(shape, p) : distanceToArc(shape, p);
}

function distanceToCircle(center: Vec2, radius: number, p: Vec2, fallbackNormal: Vec2): SurfaceSample {
  const d = sub(p, center);
  return { distance: length(d) - radius, normal: normalize(d, fallbackNormal) };
}

/**
 * Tapered capsule distance (the "uneven capsule" SDF). Works in a local frame with
 * the capsule axis along +y, mirrored across the axis so only one side is handled.
 */
export function distanceToCapsule(c: CapsuleShape, p: Vec2): SurfaceSample {
  const axis = sub(c.b, c.a);
  const h = length(axis);
  if (h < EPS) return distanceToCircle(c.a, Math.max(c.ra, c.rb), p, vec(0, -1));

  const u = scale(axis, 1 / h); // along the axis
  const v = perp(u); // across the axis
  const rel = sub(p, c.a);
  const ly = dot(rel, u);
  const lx = dot(rel, v);
  const side = lx < 0 ? -1 : 1;
  const ax = Math.abs(lx);

  // Slope of the tangent lines joining the two end circles.
  const b = (c.ra - c.rb) / h;
  const a = Math.sqrt(Math.max(0, 1 - b * b));
  const k = -b * ax + a * ly;

  let distance: number;
  let nx: number; // local normal, x across (mirrored), y along
  let ny: number;
  if (k < 0) {
    const len = Math.hypot(ax, ly);
    distance = len - c.ra;
    [nx, ny] = len < EPS ? [1, 0] : [ax / len, ly / len];
  } else if (k > a * h) {
    const len = Math.hypot(ax, ly - h);
    distance = len - c.rb;
    [nx, ny] = len < EPS ? [1, 0] : [ax / len, (ly - h) / len];
  } else {
    distance = ax * a + ly * b - c.ra;
    [nx, ny] = [a, b];
  }

  const normal = add(scale(v, nx * side), scale(u, ny));
  return { distance, normal };
}

/** Angle in [0, 2π). */
function wrapAngle(angle: number): number {
  const r = angle % TWO_PI;
  return r < 0 ? r + TWO_PI : r;
}

export function distanceToArc(arc: ArcShape, p: Vec2): SurfaceSample {
  const rel = sub(p, arc.center);
  const angle = Math.atan2(rel.y, rel.x);

  if (wrapAngle(angle - arc.start) <= arc.sweep) {
    const radial = length(rel) - arc.radius; // + outside the circle, − inside
    const outward = normalize(rel, fromAngle(arc.start));
    const normal = radial < 0 ? scale(outward, -1) : outward;
    return { distance: Math.abs(radial) - arc.thickness, normal };
  }

  // Outside the angular range: nearest end cap.
  const startPt = add(arc.center, scale(fromAngle(arc.start), arc.radius));
  const endPt = add(arc.center, scale(fromAngle(arc.start + arc.sweep), arc.radius));
  const toStart = length(sub(p, startPt));
  const toEnd = length(sub(p, endPt));
  const cap = toStart <= toEnd ? startPt : endPt;
  return distanceToCircle(cap, arc.thickness, p, normalize(rel, vec(0, -1)));
}
