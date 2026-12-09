import { aabbOverlap, circleBounds, shapeBounds, type Aabb } from "../geometry/aabb";
import { distanceToShape } from "../geometry/distance";
import type { Shape } from "../geometry/shapes";
import { onLayer, PLAYFIELD_LAYERS } from "./layers";
import type { Ball } from "./types";

/**
 * A switch the ball rolls over without touching (rollover, spinner gate, kickback
 * trigger). It fires when the ball's centre enters the shape. Because the ball moves
 * at most a quarter radius per substep, any sensor at least ~2 mm thick is never
 * skipped over.
 */
export interface Sensor {
  readonly id: string;
  readonly shape: Shape;
  readonly bounds: Aabb;
  /** Ids of balls currently over the sensor. */
  readonly inside: Set<number>;
  /** Bitmask of ball layers this sensor sees. */
  readonly layers: number;
}

export const createSensor = (id: string, shape: Shape, layers: number = PLAYFIELD_LAYERS): Sensor => ({
  id,
  shape,
  bounds: shapeBounds(shape),
  inside: new Set<number>(),
  layers,
});

export interface SensorListener {
  enter(sensor: Sensor, ball: Ball): void;
  exit(sensor: Sensor, ball: Ball): void;
}

export function updateSensor(sensor: Sensor, ball: Ball, listener: SensorListener): void {
  const over =
    onLayer(sensor.layers, ball.layer) &&
    aabbOverlap(circleBounds(ball.pos, 0), sensor.bounds) && distanceToShape(sensor.shape, ball.pos).distance <= 0;
  const was = sensor.inside.has(ball.id);
  if (over && !was) {
    sensor.inside.add(ball.id);
    listener.enter(sensor, ball);
  } else if (!over && was) {
    sensor.inside.delete(ball.id);
    listener.exit(sensor, ball);
  }
}
