import { dot, sub, scale, vec, ZERO, type Vec2 } from "../core/vec";
import { aabbOverlap, circleBounds } from "../geometry/aabb";
import { onLayer } from "./layers";
import { distanceToShape } from "../geometry/distance";
import type { Ball, Collider, Motion } from "./types";

export interface Contact {
  readonly collider: Collider;
  /** Unit normal from the surface toward the ball centre. */
  readonly normal: Vec2;
  /** How far the ball overlaps the surface. */
  readonly depth: number;
  /** Point on the surface nearest the ball centre. */
  readonly point: Vec2;
}

export function findContact(ball: Ball, collider: Collider): Contact | null {
  if (!collider.enabled || !onLayer(collider.layers, ball.layer)) return null;
  if (!aabbOverlap(circleBounds(ball.pos, ball.radius), collider.bounds)) return null;
  const sample = distanceToShape(collider.shape, ball.pos);
  if (sample.distance >= ball.radius) return null;
  // A one-way gate only blocks a ball on its exit side; from the entry side it passes.
  if (collider.oneWay && dot(sample.normal, collider.oneWay) < 0) return null;
  return {
    collider,
    normal: sample.normal,
    depth: ball.radius - sample.distance,
    point: sub(ball.pos, scale(sample.normal, sample.distance)),
  };
}

/** Velocity of a collider's surface at `point`. */
export function surfaceVelocity(motion: Motion, point: Vec2): Vec2 {
  switch (motion.kind) {
    case "static":
      return ZERO;
    case "translating":
      return motion.velocity;
    case "rotating": {
      // ω × r for rotation in the plane.
      const r = sub(point, motion.pivot);
      return vec(-motion.omega * r.y, motion.omega * r.x);
    }
  }
}
