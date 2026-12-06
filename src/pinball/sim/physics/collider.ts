import type { Vec2 } from "../core/vec";
import { shapeBounds } from "../geometry/aabb";
import type { Shape } from "../geometry/shapes";
import { PLAYFIELD_LAYERS } from "./layers";
import type { Collider, Material, Motion } from "./types";

export const STATIC: Motion = { kind: "static" };

export interface ColliderOptions {
  readonly motion?: Motion;
  readonly oneWay?: Vec2;
  /** Which ball layers this collider touches (bitmask). Default: the playfield. */
  readonly layers?: number;
}

export function createCollider(id: string, shape: Shape, material: Material, opts: ColliderOptions = {}): Collider {
  return {
    id,
    shape,
    bounds: shapeBounds(shape),
    motion: opts.motion ?? STATIC,
    material,
    enabled: true,
    oneWay: opts.oneWay,
    layers: opts.layers ?? PLAYFIELD_LAYERS,
  };
}

/** Move a kinematic collider: new shape, new motion, recomputed bounds. */
export function updateCollider(collider: Collider, shape: Shape, motion: Motion): void {
  collider.shape = shape;
  collider.motion = motion;
  collider.bounds = shapeBounds(shape);
}
