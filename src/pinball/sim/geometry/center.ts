import { add, fromAngle, lerp, scale, type Vec2 } from "../core/vec";
import type { Shape } from "./shapes";

/** A representative middle point of a shape (capsule midpoint, arc midpoint). */
export function shapeCenter(shape: Shape): Vec2 {
  if (shape.kind === "capsule") return lerp(shape.a, shape.b, 0.5);
  return add(shape.center, scale(fromAngle(shape.start + shape.sweep / 2), shape.radius));
}
