import type { SimConfig } from "../config";
import type { Tick } from "../core/time";
import { isBallOnPlunger } from "../entities/plunger";
import type { SimEvent } from "../events";
import type { SimInput } from "../input";
import { PinballSim } from "../sim";
import type { TableDef } from "../table";
import type { RulesConfig } from "./config";
import type { RuleEvent } from "./events";
import { TableRules, type RulesState } from "./tableRules";

export type GamePhase = "playing" | "gameOver";

export type GameEvent = SimEvent | RuleEvent | { readonly type: "gameOver"; readonly tick: Tick };

export interface GameStatus {
  readonly phase: GamePhase;
  /** 1-based number of the ball in play (or about to be served). */
  readonly ballNumber: number;
  readonly ballsPerGame: number;
  /** A ball is sitting on the plunger waiting to be launched. */
  readonly ballOnPlunger: boolean;
  readonly score: number;
  readonly multiplier: number;
  readonly ballSaveActive: boolean;
}

/**
 * One game of pinball: physics (PinballSim) plus rules (TableRules). Serves balls,
 * gives a drained ball back while ball save is lit, awards the end-of-ball bonus,
 * and ends after the last ball.
 */
export class PinballGame {
  readonly sim: PinballSim;
  readonly rules: TableRules;
  private phase: GamePhase = "playing";
  private ballNumber = 1;
  private serveAt: Tick | null = null;

  constructor(
    table: TableDef,
    config: SimConfig,
    private readonly rulesConfig: RulesConfig,
    seed = 1,
  ) {
    this.sim = new PinballSim(table, config);
    this.rules = new TableRules(table, rulesConfig, seed);
    this.sim.serveBall();
    this.rules.newBall();
  }

  get rulesState(): RulesState {
    return this.rules.state(this.sim.state.tick);
  }

  get status(): GameStatus {
    const { balls, plunger, tick } = this.sim.state;
    const rules = this.rules.state(tick);
    return {
      phase: this.phase,
      ballNumber: this.ballNumber,
      ballsPerGame: this.rulesConfig.ballsPerGame,
      ballOnPlunger: plunger.phase === "idle" && balls.some((b) => isBallOnPlunger(plunger.def, b)),
      score: rules.score,
      multiplier: rules.multiplier,
      ballSaveActive: rules.ballSaveActive,
    };
  }

  step(input: SimInput): GameEvent[] {
    const simEvents = this.sim.step(input);
    const tick = this.sim.state.tick;
    const events: GameEvent[] = [...simEvents, ...this.rules.apply(simEvents, input, this.sim.state)];

    const lastBallGone = simEvents.some((e) => e.type === "drain") && this.sim.state.balls.length === 0;
    if (this.phase === "playing" && lastBallGone) events.push(...this.onAllBallsDrained(tick));

    if (this.serveAt !== null && tick >= this.serveAt) {
      this.serveAt = null;
      const ball = this.sim.serveBall();
      events.push({ type: "ballServed", tick, ballId: ball.id });
    }
    return events;
  }

  private onAllBallsDrained(tick: Tick): GameEvent[] {
    if (this.rules.trySaveBall(tick)) {
      this.serveAt = tick;
      return [{ type: "ballSaved", tick }];
    }
    const events: GameEvent[] = [this.rules.endOfBall(tick)];
    if (this.ballNumber < this.rulesConfig.ballsPerGame) {
      this.ballNumber++;
      this.rules.newBall();
      this.serveAt = tick + this.rulesConfig.serveDelayTicks;
    } else {
      this.phase = "gameOver";
      events.push({ type: "gameOver", tick });
    }
    return events;
  }
}
