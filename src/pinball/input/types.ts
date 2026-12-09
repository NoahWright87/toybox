import type { Vec2 } from "../sim/core/vec";
import type { SimInput } from "../sim/input";

/** Produces one SimInput per sim tick. */
export interface InputSource {
  sample(): SimInput;
}

/**
 * How the table currently maps onto the screen. The renderer keeps this up to date;
 * touch input uses it to find the plunger under a finger.
 */
export interface ViewTransform {
  /** World point (mm) → pixel position relative to the input element's top-left. */
  worldToScreen(p: Vec2): { x: number; y: number };
  /** Screen pixels per world mm. */
  readonly zoom: number;
}

export interface ControlsConfig {
  /** Seconds of holding the keyboard plunger key to reach full pull. */
  readonly keyboardPullSeconds: number;
  /** Screen pixels of downward drag for a full pull on touch / mouse. */
  readonly dragPixelsForFullPull: number;
  /** Extra touch slop around the plunger lane, in screen pixels. */
  readonly plungerTouchSlop: number;
}
