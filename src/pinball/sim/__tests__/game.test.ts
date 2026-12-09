import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "../../content/rules";
import { DEFAULT_CONFIG } from "../../content/tuning";
import { PRACTICE_TABLE } from "../../content/tables/practice";
import { vec } from "../core/vec";
import type { GameEvent } from "../rules/game";
import { NO_INPUT } from "../input";
import { PinballGame } from "../rules/game";

const RULES = { ...DEFAULT_RULES, ballsPerGame: 2, serveDelayTicks: 30 };

/** Knock the ball on the plunger straight down the centre drain. */
function drainCurrentBall(game: PinballGame): GameEvent[] {
  const ball = game.sim.state.balls[0];
  ball.pos = vec(235, 1040);
  ball.vel = vec(0, 500);
  const events: GameEvent[] = [];
  for (let i = 0; i < 60 && !events.some((e) => e.type === "drain"); i++) events.push(...game.step(NO_INPUT));
  return events;
}

describe("game flow", () => {
  it("starts with a ball on the plunger", () => {
    const game = new PinballGame(PRACTICE_TABLE, DEFAULT_CONFIG, RULES);
    expect(game.sim.state.balls).toHaveLength(1);
    expect(game.status).toMatchObject({ phase: "playing", ballNumber: 1, ballsPerGame: 2, ballOnPlunger: true, score: 0 });
  });

  it("serves the next ball after a drain, after a short delay", () => {
    const game = new PinballGame(PRACTICE_TABLE, DEFAULT_CONFIG, RULES);
    drainCurrentBall(game);
    expect(game.status.ballNumber).toBe(2);
    expect(game.sim.state.balls).toHaveLength(0);
    const served: GameEvent[] = [];
    for (let i = 0; i < 40; i++) served.push(...game.step(NO_INPUT));
    expect(served.filter((e) => e.type === "ballServed")).toHaveLength(1);
    expect(game.sim.state.balls).toHaveLength(1);
  });

  it("ends the game when the last ball drains", () => {
    const game = new PinballGame(PRACTICE_TABLE, DEFAULT_CONFIG, RULES);
    drainCurrentBall(game);
    for (let i = 0; i < 40; i++) game.step(NO_INPUT);
    const events = drainCurrentBall(game);
    expect(events.some((e) => e.type === "gameOver")).toBe(true);
    expect(game.status.phase).toBe("gameOver");
    for (let i = 0; i < 120; i++) game.step(NO_INPUT);
    expect(game.sim.state.balls).toHaveLength(0);
  });
});
