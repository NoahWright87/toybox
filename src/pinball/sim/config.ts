import type { SpinnerPhysics } from "./elements/spinner";

/**
 * Every physics knob the sim needs. The sim never hard-codes these; default
 * values live in content/tuning.ts. Units: mm, seconds, radians.
 */
export interface SimConfig {
  readonly ballRadius: number;
  /** Down-table acceleration (mm/s²): g × sin(table slope). */
  readonly gravity: number;
  /** Fraction of velocity lost per second to rolling resistance / air. */
  readonly linearDamping: number;
  /** Hard ceiling on ball speed (mm/s). Also bounds the substep count. */
  readonly speedCap: number;
  /** Max distance the ball may move per substep, as a fraction of its radius. */
  readonly substepFraction: number;
  /** Contact resolution passes per substep. */
  readonly contactIterations: number;
  /** Impacts slower than this (mm/s) don't bounce, so the ball can come to rest. */
  readonly restingSpeed: number;
  /** Impacts at least this fast (mm/s) are reported as hit events. */
  readonly hitEventMinSpeed: number;
  readonly flipperUpSpeed: number; // rad/s
  readonly flipperDownSpeed: number; // rad/s
  readonly plungerPullSpeed: number; // mm/s while pulling back
  readonly plungerFireSpeed: number; // mm/s of the face at full pull
  readonly spinner: SpinnerPhysics;
  /** Bounciness of ball-to-ball hits (multiball). */
  readonly ballRestitution: number;
}
