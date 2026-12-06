/** Sim time is an integer tick count. Never accumulate float seconds in sim logic. */
export type Tick = number;

export const TICKS_PER_SECOND = 60;

/** Length of one tick in seconds (physics integrates with this). */
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

export const secondsToTicks = (seconds: number): Tick => Math.round(seconds * TICKS_PER_SECOND);
