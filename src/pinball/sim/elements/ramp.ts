import { add, dot, normalize, perp, scale, sub, type Vec2 } from "../core/vec";
import { capsule, offsetPolyline, polyline, splinePoints } from "../geometry/builders";
import { createCollider } from "../physics/collider";
import { ALL_LAYERS, layerBit, PLAYFIELD } from "../physics/layers";
import { createSensor } from "../physics/sensor";
import type { Material } from "../physics/types";
import type { Element } from "./element";

/**
 * A ramp: a railed track on its own collision layer, so it passes over whatever is
 * on the playfield below. A ball heading into the mouth gets lifted onto the ramp;
 * one rolling back out of the mouth (shot too weak) or reaching the exit drops back
 * onto the playfield.
 */
export interface RampDef {
  readonly id: string;
  /** Spline control points of the centre line, from the mouth to the exit. */
  readonly path: readonly Vec2[];
  /** Half the inside width of the track. */
  readonly halfWidth: number;
  readonly wallRadius: number;
  readonly material: Material;
  /** Gravity multiplier on the ramp; higher = steeper, needs a harder shot. */
  readonly gravityScale: number;
}

export interface RampState extends Element {
  readonly def: RampDef;
  readonly layer: number;
  readonly leftRail: readonly Vec2[];
  readonly rightRail: readonly Vec2[];
}

export const rampMouthId = (def: RampDef) => `${def.id}:mouth`;
export const rampExitId = (def: RampDef) => `${def.id}:exit`;

/** The first stretch of rail sits on the playfield too, like a real ramp's entrance lip. */
const LIP_POINTS = 3;

export function createRamp(def: RampDef, layer: number): RampState {
  const centre = splinePoints(def.path, 10);
  const railOffset = def.halfWidth + def.wallRadius;
  const leftRail = offsetPolyline(centre, -railOffset);
  const rightRail = offsetPolyline(centre, railOffset);
  const rampOnly = layerBit(layer);

  const rails = [leftRail, rightRail].flatMap((rail, side) =>
    polyline(rail, def.wallRadius).map((shape, i) =>
      createCollider(`${def.id}:rail${side}:${i}`, shape, def.material, {
        layers: i < LIP_POINTS ? ALL_LAYERS : rampOnly,
      }),
    ),
  );

  const inward = normalize(sub(centre[1], centre[0]));
  const across = (at: Vec2, dir: Vec2) => {
    const n = scale(perp(dir), def.halfWidth);
    return capsule(add(at, n), sub(at, n), 4);
  };
  const last = centre[centre.length - 1];
  const outward = normalize(sub(last, centre[centre.length - 2]));
  const mouthId = rampMouthId(def);

  return {
    def,
    layer,
    leftRail,
    rightRail,
    colliders: rails,
    sensors: [createSensor(mouthId, across(centre[0], inward), ALL_LAYERS), createSensor(rampExitId(def), across(last, outward), rampOnly)],
    onSensorEnter(sensorId, ball) {
      ball.layer = sensorId === mouthId && dot(ball.vel, inward) > 0 ? layer : PLAYFIELD;
    },
  };
}
