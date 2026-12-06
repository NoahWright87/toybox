import { findContact } from "./contact";
import { resolveContact } from "./resolve";
import type { Ball, Collider } from "./types";

export type HitListener = (colliderId: string, speed: number) => void;

/**
 * Resolve every overlap between the ball and the colliders. Moving colliders go
 * first and static ones last, so when a flipper pins the ball against a wall the
 * wall wins and the ball can't be shoved through it.
 */
export function collideBall(
  ball: Ball,
  moving: readonly Collider[],
  statics: readonly Collider[],
  iterations: number,
  restingSpeed: number,
  onHit: HitListener,
): void {
  for (let i = 0; i < iterations; i++) {
    const touchedMoving = resolveAll(ball, moving, restingSpeed, onHit);
    const touchedStatic = resolveAll(ball, statics, restingSpeed, onHit);
    if (!touchedMoving && !touchedStatic) return;
  }
}

function resolveAll(ball: Ball, colliders: readonly Collider[], restingSpeed: number, onHit: HitListener): boolean {
  let touched = false;
  for (const collider of colliders) {
    const contact = findContact(ball, collider);
    if (!contact) continue;
    touched = true;
    const impact = resolveContact(ball, contact, restingSpeed);
    if (impact > 0) onHit(collider.id, impact);
  }
  return touched;
}
