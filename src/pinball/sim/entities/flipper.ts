import { add, fromAngle, scale, type Vec2 } from "../core/vec";
import { capsule } from "../geometry/builders";
import type { CapsuleShape } from "../geometry/shapes";
import { createCollider, updateCollider } from "../physics/collider";
import type { Collider, Material } from "../physics/types";

export type Side = "left" | "right";

export interface FlipperDef {
  readonly id: string;
  /** Which flipper button drives it. */
  readonly side: Side;
  readonly pivot: Vec2;
  readonly length: number;
  readonly baseRadius: number;
  readonly tipRadius: number;
  /** Angle (Math.atan2 convention) of the pivot→tip axis when released. */
  readonly restAngle: number;
  /** Angle when the button is held. */
  readonly upAngle: number;
  readonly material: Material;
}

export interface FlipperState {
  readonly def: FlipperDef;
  angle: number;
  /** Current angular velocity (rad/s); hits pick this up. */
  omega: number;
  readonly collider: Collider;
}

export function flipperShape(def: FlipperDef, angle: number): CapsuleShape {
  const tip = add(def.pivot, scale(fromAngle(angle), def.length));
  return capsule(def.pivot, tip, def.baseRadius, def.tipRadius);
}

export function createFlipper(def: FlipperDef): FlipperState {
  const collider = createCollider(def.id, flipperShape(def, def.restAngle), def.material, {
    motion: { kind: "rotating", pivot: def.pivot, omega: 0 },
  });
  return { def, angle: def.restAngle, omega: 0, collider };
}

/** Swing toward the up or rest angle at a fixed speed, stopping dead at the end stop. */
export function stepFlipper(
  flipper: FlipperState,
  pressed: boolean,
  dt: number,
  upSpeed: number,
  downSpeed: number,
): void {
  const { def } = flipper;
  const target = pressed ? def.upAngle : def.restAngle;
  const maxStep = (pressed ? upSpeed : downSpeed) * dt;
  const diff = target - flipper.angle;
  const move = Math.abs(diff) <= maxStep ? diff : Math.sign(diff) * maxStep;

  flipper.angle += move;
  flipper.omega = move / dt;
  updateCollider(flipper.collider, flipperShape(def, flipper.angle), {
    kind: "rotating",
    pivot: def.pivot,
    omega: flipper.omega,
  });
}

/** Fastest any point on this flipper can move (mm/s); used to size substeps. */
export const flipperMaxSurfaceSpeed = (def: FlipperDef, maxOmega: number): number =>
  maxOmega * (def.length + def.tipRadius);
