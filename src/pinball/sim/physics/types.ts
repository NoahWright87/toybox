import type { Vec2 } from "../core/vec";
import type { Aabb } from "../geometry/aabb";
import type { Shape } from "../geometry/shapes";

export interface Material {
  /** Bounciness: 0 = dead stop, 1 = perfectly elastic. */
  readonly restitution: number;
  /** Tangential (sliding) friction coefficient. */
  readonly friction: number;
  /**
   * Active kicker (pop bumper, slingshot): when struck at least `kickMinImpact` hard,
   * the ball leaves at no less than this speed along the surface normal (mm/s).
   */
  readonly kick?: number;
  readonly kickMinImpact?: number;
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
  /** Disabled colliders are ignored (e.g. a drop target that has dropped). */
  enabled: boolean;
  /**
   * One-way gate: balls pass freely travelling in this direction and are blocked
   * coming back the other way.
   */
  readonly oneWay?: Vec2;
  /** Bitmask of ball layers this collider touches (see physics/layers). */
  readonly layers: number;
}

export interface Ball {
  readonly id: number;
  pos: Vec2;
  vel: Vec2;
  readonly radius: number;
  /** 0 = on the playfield; 1+ = riding a ramp. */
  layer: number;
}
