/** The player's controls for one tick. Input adapters produce one of these per tick. */
export interface SimInput {
  readonly leftFlipper: boolean;
  readonly rightFlipper: boolean;
  /** How far the player is drawing the plunger back, 0–1. Dropping to 0 fires it. */
  readonly plungerPull: number;
}

export const NO_INPUT: SimInput = { leftFlipper: false, rightFlipper: false, plungerPull: 0 };
