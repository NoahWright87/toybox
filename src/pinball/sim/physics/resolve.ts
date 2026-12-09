import { add, dot, length, scale, sub } from "../core/vec";
import type { Contact } from "./contact";
import { surfaceVelocity } from "./contact";
import type { Ball } from "./types";

/**
 * Push the ball out of the surface and bounce it off, treating the collider as
 * infinitely heavy. Moving surfaces (flippers, plunger) hand their velocity to the
 * ball. Returns the impact speed along the normal (0 if the ball was separating).
 */
export function resolveContact(ball: Ball, contact: Contact, restingSpeed: number): number {
  const { normal, depth, collider } = contact;
  ball.pos = add(ball.pos, scale(normal, depth));

  const surfaceVel = surfaceVelocity(collider.motion, contact.point);
  const relative = sub(ball.vel, surfaceVel);
  const normalSpeed = dot(relative, normal);
  if (normalSpeed >= 0) return 0;

  const impact = -normalSpeed;
  const restitution = impact < restingSpeed ? 0 : collider.material.restitution;

  // Coulomb friction: the normal impulse limits how much sliding speed is removed.
  const tangent = sub(relative, scale(normal, normalSpeed));
  const tangentSpeed = length(tangent);
  const normalImpulse = (1 + restitution) * impact;
  const keptTangent =
    tangentSpeed > 0
      ? scale(tangent, Math.max(0, tangentSpeed - collider.material.friction * normalImpulse) / tangentSpeed)
      : tangent;

  const { kick, kickMinImpact = 0 } = collider.material;
  const bounce = restitution * impact;
  const outSpeed = kick !== undefined && impact >= kickMinImpact ? Math.max(bounce, kick) : bounce;

  ball.vel = add(surfaceVel, add(keptTangent, scale(normal, outSpeed)));
  return impact;
}
