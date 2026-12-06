import type { Vec2 } from "../core/vec";
import type { Aabb } from "../geometry/aabb";
import type { Shape } from "../geometry/shapes";

export interface Material {
  /** Bounciness: 0 = dead stop, 1 = perfectly elastic. */
  readonly restitution: number;
  /** Tangential (sliding) friction coefficient. */
  readonly friction: number;
}

/** How a collider's surface moves, so hits pick up its velocity (flippers, plunger). */
export type Motion =
  | { readonly kind: "static" }
  | { readonly kind: "rotating"; readonly pivot: Vec2; readonly omega: number }
  | { readonly kind: "translating"; readonly velocity: Vec2 };

export interface Collider {
  readonly id: string;
  shape: Shape;
  bounds: Aabb;
  motion: Motion;
  readonly material: Material;
}

export interface Ball {
  readonly id: number;
  pos: Vec2;
  vel: Vec2;
  readonly radius: number;
}
