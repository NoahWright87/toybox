import { shapeBounds } from "../geometry/aabb";
import type { Shape } from "../geometry/shapes";
import type { Collider, Material, Motion } from "./types";

export const STATIC: Motion = { kind: "static" };

export function createCollider(id: string, shape: Shape, material: Material, motion: Motion = STATIC): Collider {
  return { id, shape, bounds: shapeBounds(shape), motion, material };
}

/** Move a kinematic collider: new shape, new motion, recomputed bounds. */
export function updateCollider(collider: Collider, shape: Shape, motion: Motion): void {
  collider.shape = shape;
  collider.motion = motion;
  collider.bounds = shapeBounds(shape);
}
