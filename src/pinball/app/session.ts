import type { SimConfig } from "../sim/config";
import type { InputSource } from "../input/types";
import type { RulesConfig } from "../sim/rules/config";
import { PinballGame, type GameEvent, type GameStatus } from "../sim/rules/game";
import type { TableDef } from "../sim/table";
import { FixedStepClock } from "./fixedStepClock";

export type StatusListener = (status: GameStatus) => void;
export type EventListener = (events: readonly GameEvent[]) => void;

/**
 * A running pinball session: advances the current game in fixed ticks from frame
 * times, feeds it input, and starts a new game when the player pulls the plunger
 * after game over. Renderer-agnostic.
 */
export class PinballSession {
  private gameInstance: PinballGame;
  private readonly clock = new FixedStepClock();
  private readonly listeners = new Set<StatusListener>();
  private readonly eventListeners = new Set<EventListener>();
  private lastStatusKey = "";

  constructor(
    private readonly table: TableDef,
    private readonly config: SimConfig,
    private readonly rules: RulesConfig,
    private readonly input: InputSource,
    /** Seeds each game's rules (skill shot lane). Inject for reproducible sessions. */
    private readonly nextSeed: () => number = () => 1,
  ) {
    this.gameInstance = this.createGame();
  }

  get game(): PinballGame {
    return this.gameInstance;
  }

  /** Run as many ticks as `frameMs` covers. Returns everything that happened. */
  advance(frameMs: number): GameEvent[] {
    const events: GameEvent[] = [];
    const ticks = this.clock.ticksFor(frameMs);
    for (let i = 0; i < ticks; i++) {
      const input = this.input.sample();
      if (this.gameInstance.status.phase === "gameOver" && input.plungerPull > 0) {
        this.newGame();
        continue;
      }
      events.push(...this.gameInstance.step(input));
    }
    this.notifyIfChanged();
    if (events.length > 0) for (const listener of this.eventListeners) listener(events);
    return events;
  }

  newGame(): void {
    this.gameInstance = this.createGame();
    this.notifyIfChanged();
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.gameInstance.status);
    return () => this.listeners.delete(listener);
  }

  /** Hear about everything that happens (for messages, sound, effects). */
  onEvents(listener: EventListener): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  private createGame(): PinballGame {
    return new PinballGame(this.table, this.config, this.rules, this.nextSeed());
  }

  private notifyIfChanged(): void {
    const status = this.gameInstance.status;
    const key = [
      status.phase,
      status.ballNumber,
      status.ballOnPlunger,
      status.score,
      status.multiplier,
      status.ballSaveActive,
      status.multiballActive,
    ].join("|");
    if (key === this.lastStatusKey) return;
    this.lastStatusKey = key;
    for (const listener of this.listeners) listener(status);
  }
}
