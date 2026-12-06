import type { Vec2 } from "../core/vec";
import type { Shape } from "../geometry/shapes";
import { createSensor } from "../physics/sensor";
import type { Element } from "./element";

/**
 * Outlane saver: while armed, a ball rolling over its switch is fired back up the
 * lane. Rules decide when it is armed.
 */
export interface KickbackDef {
  readonly id: string;
  readonly trigger: Shape;
  /** Velocity the ball is launched with (mm/s). */
  readonly launch: Vec2;
  readonly startArmed: boolean;
}

export interface KickbackState extends Element {
  readonly def: KickbackDef;
  armed: boolean;
}

export function createKickback(def: KickbackDef): KickbackState {
  const kickback: KickbackState = {
    def,
    colliders: [],
    sensors: [createSensor(def.id, def.trigger)],
    armed: def.startArmed,
    onSensorEnter(_id, ball, emit) {
      if (!kickback.armed) return;
      kickback.armed = false;
      ball.vel = def.launch;
      emit({ type: "kickback", kickbackId: def.id, ballId: ball.id });
    },
  };
  return kickback;
}
