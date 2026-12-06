import type { Material } from "../sim/physics/types";

export const MATERIALS = {
  wall: { restitution: 0.45, friction: 0.05 }, // TUNE
  rubber: { restitution: 0.7, friction: 0.1 }, // TUNE
  target: { restitution: 0.5, friction: 0.05 }, // TUNE
  flipper: { restitution: 0.55, friction: 0.1 }, // TUNE: real flipper rubber is lively
  plunger: { restitution: 0.15, friction: 0 }, // TUNE
  popBumper: { restitution: 0.5, friction: 0, kick: 1500, kickMinImpact: 30 }, // TUNE
  slingKick: { restitution: 0.7, friction: 0.05, kick: 1400, kickMinImpact: 250 }, // TUNE
} as const satisfies Record<string, Material>;
