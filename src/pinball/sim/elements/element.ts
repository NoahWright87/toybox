import type { Emit } from "../events";
import type { Sensor } from "../physics/sensor";
import type { Ball, Collider } from "../physics/types";

/**
 * A table element's physical parts plus optional behaviour hooks. The sim owns the
 * physics loop and calls these hooks; elements never step physics themselves.
 */
export interface Element {
  readonly colliders: readonly Collider[];
  readonly sensors: readonly Sensor[];
  /** A ball struck one of this element's colliders. */
  onHit?(colliderId: string, ball: Ball, impact: number, emit: Emit): void;
  /** A ball's centre moved onto one of this element's sensors. */
  onSensorEnter?(sensorId: string, ball: Ball, emit: Emit): void;
  /** Once per tick, after physics. */
  onTick?(dt: number, balls: readonly Ball[], emit: Emit): void;
}
