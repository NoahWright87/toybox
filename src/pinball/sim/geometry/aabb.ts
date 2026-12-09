import type { Vec2 } from "../core/vec";
import type { Shape } from "./shapes";

export interface Aabb {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function shapeBounds(shape: Shape): Aabb {
  if (shape.kind === "capsule") {
    const r = Math.max(shape.ra, shape.rb);
    return {
      minX: Math.min(shape.a.x, shape.b.x) - r,
      minY: Math.min(shape.a.y, shape.b.y) - r,
      maxX: Math.max(shape.a.x, shape.b.x) + r,
      maxY: Math.max(shape.a.y, shape.b.y) + r,
    };
  }
  // Conservative: the whole circle the arc lies on.
  const r = shape.radius + shape.thickness;
  return {
    minX: shape.center.x - r,
    minY: shape.center.y - r,
    maxX: shape.center.x + r,
    maxY: shape.center.y + r,
  };
}

export function circleBounds(center: Vec2, radius: number): Aabb {
  return {
    minX: center.x - radius,
    minY: center.y - radius,
    maxX: center.x + radius,
    maxY: center.y + radius,
  };
}

export const aabbOverlap = (a: Aabb, b: Aabb): boolean =>
  a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
