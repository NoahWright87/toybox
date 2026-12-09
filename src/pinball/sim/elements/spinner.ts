import { dot, normalize, perp, sub, type Vec2 } from "../core/vec";
import { capsule } from "../geometry/builders";
import { createSensor } from "../physics/sensor";
import type { Element } from "./element";

/** A flat plate hung across a lane on a wire; a ball passing through sets it spinning. */
export interface SpinnerDef {
  readonly id: string;
  readonly a: Vec2;
  readonly b: Vec2;
}

export interface SpinnerPhysics {
  /** Spin rate (rad/s) imparted per mm/s of ball speed through the gate. */
  readonly spinPerSpeed: number;
  /** Proportional slowdown per second (air drag). */
  readonly damping: number;
  /** Constant slowdown (rad/s²) from bearing friction, so it eventually stops. */
  readonly friction: number;
}

export interface SpinnerState extends Element {
  readonly def: SpinnerDef;
  /** Plate angle around its wire (rad). 0 = flat across the lane. */
  angle: number;
  omega: number;
}

const HALF_TURN = Math.PI;

export function createSpinner(def: SpinnerDef, physics: SpinnerPhysics): SpinnerState {
  const across = perp(normalize(sub(def.b, def.a)));
  const spinner: SpinnerState = {
    def,
    colliders: [],
    sensors: [createSensor(def.id, capsule(def.a, def.b, 3))],
    angle: 0,
    omega: 0,
    onSensorEnter(_id, ball) {
      // Direction of travel through the gate sets the spin direction.
      spinner.omega += dot(ball.vel, across) * physics.spinPerSpeed;
    },
    onTick(dt, _balls, emit) {
      if (spinner.omega === 0) return;
      const before = Math.floor(spinner.angle / HALF_TURN);
      spinner.angle += spinner.omega * dt;
      const after = Math.floor(spinner.angle / HALF_TURN);
      for (let i = 0; i < Math.abs(after - before); i++) emit({ type: "spinnerSpin", spinnerId: def.id });

      const slowed = spinner.omega * Math.exp(-physics.damping * dt);
      const braked = Math.abs(slowed) - physics.friction * dt;
      spinner.omega = braked <= 0 ? 0 : Math.sign(slowed) * braked;
    },
  };
  return spinner;
}
