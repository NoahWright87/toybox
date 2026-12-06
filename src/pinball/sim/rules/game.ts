import type { SimConfig } from "../config";
import type { Tick } from "../core/time";
import { vec } from "../core/vec";
import { isBallOnPlunger } from "../entities/plunger";
import type { SimEvent } from "../events";
import type { SimInput } from "../input";
import { PinballSim } from "../sim";
import type { TableDef } from "../table";
import type { RulesConfig } from "./config";
import type { RuleEvent } from "./events";
import { TableRules, type RulesState } from "./tableRules";

export type GamePhase = "playing" | "gameOver";

/** Gap between auto-launched multiball balls. */
const LAUNCH_SPACING_TICKS = 45;
/** A ball this far up the shooter lane from the plunger still blocks the next launch. */
const LANE_CLEARANCE = 200;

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
  readonly multiballActive: boolean;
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
  /** Multiball balls still to be fired up the shooter lane, and when the next may go. */
  private launchesQueued = 0;
  private nextLaunchAt: Tick = 0;

  constructor(
    table: TableDef,
    private readonly config: SimConfig,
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
      multiballActive: rules.multiballActive,
    };
  }

  step(input: SimInput): GameEvent[] {
    const simEvents = this.sim.step(input);
    const tick = this.sim.state.tick;
    const ballsInPlay = this.sim.state.balls.length + this.launchesQueued;
    const ruleEvents = this.rules.apply(simEvents, input, this.sim.state, ballsInPlay);
    const events: GameEvent[] = [...simEvents, ...ruleEvents];

    for (const e of ruleEvents) if (e.type === "multiballStart") this.queueLaunches(e.extraBalls, tick);
    this.launchIfDue(tick, events);

    const lastBallGone = simEvents.some((e) => e.type === "drain") && ballsInPlay === 0;
    if (this.phase === "playing" && lastBallGone) events.push(...this.onAllBallsDrained(tick));

    if (this.serveAt !== null && tick >= this.serveAt) {
      this.serveAt = null;
      const ball = this.sim.serveBall();
      events.push({ type: "ballServed", tick, ballId: ball.id });
    }
    return events;
  }

  private queueLaunches(count: number, tick: Tick): void {
    this.launchesQueued += count;
    this.nextLaunchAt = Math.max(this.nextLaunchAt, tick);
  }

  /** Auto-plunge queued multiball balls, one at a time, once the shooter lane is clear. */
  private launchIfDue(tick: Tick, events: GameEvent[]): void {
    if (this.launchesQueued === 0 || tick < this.nextLaunchAt) return;
    const { plunger, balls } = this.sim.state;
    this.nextLaunchAt = tick + LAUNCH_SPACING_TICKS;

    // A ball waiting on the plunger would block the lane forever: fire it first.
    const waiting = balls.find((b) => isBallOnPlunger(plunger.def, b));
    if (waiting) {
      waiting.vel = vec(0, -this.config.plungerFireSpeed);
      return;
    }
    const inLane = (b: (typeof balls)[number]) =>
      Math.abs(b.pos.x - plunger.def.x) < plunger.def.width && b.pos.y > plunger.def.ledgeY - LANE_CLEARANCE;
    if (balls.some(inLane)) return;

    this.launchesQueued--;
    const ball = this.sim.launchBall(this.config.plungerFireSpeed);
    events.push({ type: "ballServed", tick, ballId: ball.id });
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
