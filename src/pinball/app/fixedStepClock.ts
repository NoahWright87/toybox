import { TICK_SECONDS } from "../sim/core/time";

const TICK_MS = TICK_SECONDS * 1000;

/**
 * Converts variable frame times into a whole number of fixed sim ticks, carrying
 * the remainder. Long gaps (tab hidden, debugger) are clamped instead of replayed.
 */
export class FixedStepClock {
  private carry = 0;

  constructor(private readonly maxTicksPerFrame = 5) {}

  ticksFor(frameMs: number): number {
    this.carry += Math.max(0, frameMs);
    const ticks = Math.floor(this.carry / TICK_MS);
    this.carry -= ticks * TICK_MS;
    if (ticks > this.maxTicksPerFrame) {
      this.carry = 0;
      return this.maxTicksPerFrame;
    }
    return ticks;
  }
}
