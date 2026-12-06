import type { Tick } from "../core/time";

/**
 * Ball save: for a short time after a ball leaves the shooter lane, draining it
 * gives it back. One save per ball.
 */
export class BallSave {
  private until: Tick | null = null;
  private available = true;

  constructor(private readonly durationTicks: number) {}

  /** A fresh ball: the save is available again, starting when it's launched. */
  reset(): void {
    this.until = null;
    this.available = true;
  }

  /** The ball has left the shooter lane. Starts the timer the first time only. */
  launched(tick: Tick): void {
    if (this.available && this.until === null) this.until = tick + this.durationTicks;
  }

  isActive(tick: Tick): boolean {
    return this.available && this.until !== null && tick <= this.until;
  }

  /** Spend the save (the drained ball was given back). */
  use(): void {
    this.available = false;
  }
}
