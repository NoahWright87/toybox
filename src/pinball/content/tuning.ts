import type { SimConfig } from "../sim/config";

/**
 * Default physics tuning. Units: mm, seconds, radians. A real pinball is 27 mm
 * across and a standard playfield is ~508 × 1066 mm tilted about 6.5°.
 */
export const DEFAULT_CONFIG: SimConfig = {
  ballRadius: 13.5,
  gravity: 1100, // TUNE: 9810 × sin(6.5°) ≈ 1110
  linearDamping: 0.05, // TUNE
  speedCap: 6000, // TUNE
  substepFraction: 0.25,
  contactIterations: 4,
  restingSpeed: 40, // TUNE
  hitEventMinSpeed: 150, // TUNE
  flipperUpSpeed: 34, // TUNE: a real flipper swings ~55° in ~30 ms
  flipperDownSpeed: 16, // TUNE
  plungerPullSpeed: 300, // TUNE
  plungerFireSpeed: 2600, // TUNE: full pull reaches the top of a 1.5 m table
  ballRestitution: 0.9, // TUNE
  spinner: {
    spinPerSpeed: 0.02, // TUNE: 2000 mm/s through the gate → 40 rad/s
    damping: 0.4, // TUNE
    friction: 4, // TUNE
  },
};
