import type { SimConfig } from "../config";
import { isBallOnPlunger } from "../entities/plunger";
import type { Tick } from "../core/time";
import type { SimEvent } from "../events";
import type { SimInput } from "../input";
import { PinballSim } from "../sim";
import type { TableDef } from "../table";
import type { RulesConfig } from "./config";

export type GamePhase = "playing" | "gameOver";

export interface GameStatus {
  readonly phase: GamePhase;
  /** 1-based number of the ball in play (or about to be served). */
  readonly ballNumber: number;
  readonly ballsPerGame: number;
  /** A ball is sitting on the plunger waiting to be launched. */
  readonly ballOnPlunger: boolean;
}

/**
 * One game of pinball: serves a ball, waits for it to drain, serves the next,
 * and ends after the last ball. Physics lives in the wrapped PinballSim.
 */
export class PinballGame {
  readonly sim: PinballSim;
  private phase: GamePhase = "playing";
  private ballNumber = 1;
  private serveAt: Tick | null = null;

  constructor(
    table: TableDef,
    config: SimConfig,
    private readonly rules: RulesConfig,
  ) {
    this.sim = new PinballSim(table, config);
    this.sim.serveBall();
  }

  get status(): GameStatus {
    const { balls, plunger } = this.sim.state;
    return {
      phase: this.phase,
      ballNumber: this.ballNumber,
      ballsPerGame: this.rules.ballsPerGame,
      ballOnPlunger: plunger.phase === "idle" && balls.some((b) => isBallOnPlunger(plunger.def, b)),
    };
  }

  step(input: SimInput): SimEvent[] {
    const events = this.sim.step(input);
    const tick = this.sim.state.tick;

    if (this.phase === "playing" && events.some((e) => e.type === "drain") && this.sim.state.balls.length === 0) {
      if (this.ballNumber < this.rules.ballsPerGame) {
        this.ballNumber++;
        this.serveAt = tick + this.rules.serveDelayTicks;
      } else {
        this.phase = "gameOver";
        events.push({ type: "gameOver", tick });
      }
    }

    if (this.serveAt !== null && tick >= this.serveAt) {
      this.serveAt = null;
      const ball = this.sim.serveBall();
      events.push({ type: "ballServed", tick, ballId: ball.id });
    }
    return events;
  }
}
