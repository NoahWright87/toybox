import { add, length, scale, vec, type Vec2 } from "../core/vec";
import type { Ball } from "./types";

/**
 * Apply gravity and damping, cap the speed, then move the ball (semi-implicit Euler).
 * Capping before moving is what keeps the substep travel bound — and so the
 * no-tunneling guarantee — true even if something set an absurd velocity.
 */
export function integrateBall(
  ball: Ball,
  dt: number,
  gravity: number,
  linearDamping: number,
  speedCap: number,
): void {
  const damped = scale(add(ball.vel, vec(0, gravity * dt)), Math.max(0, 1 - linearDamping * dt));
  ball.vel = capped(damped, speedCap);
  ball.pos = add(ball.pos, scale(ball.vel, dt));
}

function capped(v: Vec2, speedCap: number): Vec2 {
  const speed = length(v);
  return speed > speedCap ? scale(v, speedCap / speed) : v;
}
