import { add, distance, normalize, perp, scale, sub, vec, type Vec2 } from "../core/vec";
import type { ArcShape, CapsuleShape } from "./shapes";

/** Helpers for authoring table geometry. Pure functions, used by content and tests. */

export const capsule = (a: Vec2, b: Vec2, ra: number, rb: number = ra): CapsuleShape => ({
  kind: "capsule",
  a,
  b,
  ra,
  rb,
});

export const post = (center: Vec2, radius: number): CapsuleShape => capsule(center, center, radius);

const DEG = Math.PI / 180;

/**
 * Arc from `startDeg` sweeping `sweepDeg` degrees clockwise (on screen).
 * 0° points right, 90° points down, -90° points up.
 */
export const arc = (
  center: Vec2,
  radius: number,
  startDeg: number,
  sweepDeg: number,
  thickness: number,
): ArcShape => ({
  kind: "arc",
  center,
  radius,
  start: startDeg * DEG,
  sweep: sweepDeg * DEG,
  thickness,
});

/** A connected chain of straight walls through `points`. */
export function polyline(points: readonly Vec2[], radius: number, closed = false): CapsuleShape[] {
  const out: CapsuleShape[] = [];
  for (let i = 0; i + 1 < points.length; i++) out.push(capsule(points[i], points[i + 1], radius));
  if (closed && points.length > 2) out.push(capsule(points[points.length - 1], points[0], radius));
  return out;
}

/**
 * The same path shifted sideways by `offset` (positive = to the right of travel in
 * screen space). Corners use the average of the neighbouring segment normals.
 */
export function offsetPolyline(points: readonly Vec2[], offset: number): Vec2[] {
  const normalAt = (i: number) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    return normalize(perp(sub(b, a)));
  };
  return points.map((p, i) => add(p, scale(normalAt(i), offset)));
}

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return vec(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y));
}

/**
 * Points along a Catmull-Rom spline passing through every control point,
 * spaced roughly `step` apart. Feed the result to `polyline` for a curved wall.
 */
export function splinePoints(controls: readonly Vec2[], step: number): Vec2[] {
  if (controls.length < 2) return [...controls];
  const out: Vec2[] = [controls[0]];
  const n = controls.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controls[Math.max(0, i - 1)];
    const p1 = controls[i];
    const p2 = controls[i + 1];
    const p3 = controls[Math.min(n - 1, i + 2)];
    const pieces = Math.max(1, Math.ceil(distance(p1, p2) / step));
    for (let s = 1; s <= pieces; s++) out.push(catmullRom(p0, p1, p2, p3, s / pieces));
  }
  return out;
}
