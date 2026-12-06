import { Rng } from "./core/rng";
import { distance } from "./core/vec";
import type { SimInput } from "./input";
import type { SimState } from "./sim";

/**
 * A simple seeded bot for headless testing: flips when a ball comes down near a
 * flipper (with some randomness), and plunges at a random strength whenever a
 * ball is sitting on the plunger.
 */
export class AutoPlayer {
  private readonly rng: Rng;
  private pullTarget = 0;
  private pullTicks = 0;
  private holdLeft = 0;
  private holdRight = 0;

  constructor(seed: number) {
    this.rng = new Rng(seed);
  }

  next(state: SimState): SimInput {
    return {
      ...this.flippers(state),
      plungerPull: this.plunger(state),
    };
  }

  private flippers(state: SimState): Pick<SimInput, "leftFlipper" | "rightFlipper"> {
    for (const f of state.flippers) {
      const threatened = state.balls.some(
        (b) => b.vel.y > 0 && distance(b.pos, f.def.pivot) < f.def.length + 30,
      );
      if (threatened && this.rng.chance(0.25)) {
        const hold = 8 + Math.floor(this.rng.range(0, 12));
        if (f.def.side === "left") this.holdLeft = hold;
        else this.holdRight = hold;
      }
    }
    if (this.rng.chance(0.005)) this.holdLeft = 10;
    if (this.rng.chance(0.005)) this.holdRight = 10;
    const out = { leftFlipper: this.holdLeft > 0, rightFlipper: this.holdRight > 0 };
    this.holdLeft = Math.max(0, this.holdLeft - 1);
    this.holdRight = Math.max(0, this.holdRight - 1);
    return out;
  }

  private plunger(state: SimState): number {
    const plunger = state.plunger.def;
    const onPlunger = state.balls.some(
      (b) => Math.abs(b.pos.x - plunger.x) < 10 && plunger.ledgeY - b.pos.y < 40 && Math.hypot(b.vel.x, b.vel.y) < 5,
    );
    if (this.pullTicks > 0) {
      this.pullTicks--;
      return this.pullTarget;
    }
    if (onPlunger && state.plunger.phase === "idle" && this.rng.chance(0.05)) {
      this.pullTarget = this.rng.range(0.2, 1);
      this.pullTicks = 45;
      return this.pullTarget;
    }
    return 0;
  }
}
