import type { Material } from "../sim/physics/types";

export const MATERIALS = {
  wall: { restitution: 0.45, friction: 0.05 }, // TUNE
  rubber: { restitution: 0.7, friction: 0.1 }, // TUNE
  flipper: { restitution: 0.3, friction: 0.1 }, // TUNE
  plunger: { restitution: 0.15, friction: 0 }, // TUNE
} as const satisfies Record<string, Material>;
