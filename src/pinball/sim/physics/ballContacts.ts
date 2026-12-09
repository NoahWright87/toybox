import { add, dot, length, scale, sub } from "../core/vec";
import type { Ball } from "./types";

/**
 * Equal-mass ball-to-ball collisions (multiball). Balls on different layers (one on a
 * ramp, one below it) pass each other. Overlap is split evenly; wall contacts are
 * resolved afterwards, so a ball can never be shoved through a wall this way.
 */
export function collideBalls(balls: readonly Ball[], restitution: number): void {
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i];
      const b = balls[j];
      if (a.layer !== b.layer) continue;
      const delta = sub(a.pos, b.pos);
      const dist = length(delta);
      const minDist = a.radius + b.radius;
      if (dist >= minDist || dist === 0) continue;

      const n = scale(delta, 1 / dist);
      const push = (minDist - dist) / 2;
      a.pos = add(a.pos, scale(n, push));
      b.pos = sub(b.pos, scale(n, push));

      const closing = dot(sub(a.vel, b.vel), n);
      if (closing >= 0) continue;
      const impulse = (-(1 + restitution) * closing) / 2;
      a.vel = add(a.vel, scale(n, impulse));
      b.vel = sub(b.vel, scale(n, impulse));
    }
  }
}
