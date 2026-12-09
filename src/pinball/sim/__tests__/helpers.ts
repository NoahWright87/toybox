import { DEFAULT_CONFIG } from "../../content/tuning";
import type { SimConfig } from "../config";
import { vec } from "../core/vec";
import type { FlipperDef } from "../entities/flipper";
import type { Shape } from "../geometry/shapes";
import { NO_INPUT, type SimInput } from "../input";
import type { SimEvent } from "../events";
import { PinballSim } from "../sim";
import type { Material } from "../physics/types";
import type { TableDef } from "../table";

export const WALL: Material = { restitution: 0.5, friction: 0.05 };

/** A table with just the given geometry; the plunger is parked far off to the side. */
export function testSim(
  shapes: Shape[],
  opts: { flippers?: FlipperDef[]; config?: Partial<SimConfig>; height?: number; extras?: Partial<TableDef> } = {},
): PinballSim {
  return new PinballSim(
    {
      ...opts.extras,
      id: "test",
      width: 1000,
      height: opts.height ?? 1000,
      walls: [...shapes.map((shape, i) => ({ id: `wall:${i}`, shape, material: WALL })), ...(opts.extras?.walls ?? [])],
      flippers: opts.flippers ?? [],
      plunger: {
        id: "plunger",
        x: -5000,
        width: 30,
        ledgeY: -5000,
        faceRise: 3,
        travel: 50,
        material: WALL,
      },
    },
    { ...DEFAULT_CONFIG, ...opts.config },
  );
}

/** Step `ticks` times with a fixed input, collecting all events. */
export function run(sim: PinballSim, ticks: number, input: SimInput = NO_INPUT): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...sim.step(input));
  return events;
}

export const origin = vec(0, 0);
