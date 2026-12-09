import type { Tick } from "../core/time";

/**
 * Ball save: for a while after a ball first leaves the shooter lane, any drain gives
 * the ball back, however many times it happens. The timer starts on the first launch
 * of each ball and is not restarted by relaunching a saved ball, so the window is
 * bounded. The opening seconds of a ball should never be what loses it.
 */
export class BallSave {
  private until: Tick | null = null;

  constructor(private readonly durationTicks: number) {}

  /** A fresh ball: the save starts again when it's launched. */
  reset(): void {
    this.until = null;
  }

  /** The ball has left the shooter lane. Starts the timer the first time only. */
  launched(tick: Tick): void {
    if (this.until === null) this.until = tick + this.durationTicks;
  }

  isActive(tick: Tick): boolean {
    return this.until !== null && tick <= this.until;
  }
}
