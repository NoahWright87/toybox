import type { Vec2 } from "../core/vec";

/**
 * A capsule from `a` to `b` whose radius tapers from `ra` to `rb`.
 * - a wall segment is a capsule with a small constant radius
 * - a post is a capsule with a === b
 * - a flipper is a capsule tapering from its pivot to its tip
 */
export interface CapsuleShape {
  readonly kind: "capsule";
  readonly a: Vec2;
  readonly b: Vec2;
  readonly ra: number;
  readonly rb: number;
}

/**
 * A circular arc with thickness. Angles follow Math.atan2 (y-down, so increasing
 * angle turns clockwise on screen). The arc covers [start, start + sweep], sweep > 0.
 */
export interface ArcShape {
  readonly kind: "arc";
  readonly center: Vec2;
  readonly radius: number;
  readonly start: number;
  readonly sweep: number;
  /** Half-thickness of the arc wall. */
  readonly thickness: number;
}

export type Shape = CapsuleShape | ArcShape;

/** Signed distance from a point to a shape's surface, plus the outward surface normal. */
export interface SurfaceSample {
  /** Negative when the point is inside the shape. */
  readonly distance: number;
  /** Unit normal pointing from the surface toward the point. */
  readonly normal: Vec2;
}
