import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "../../../content/rules";
import { NEBULA_TABLE } from "../../../content/tables/nebula";
import { DEFAULT_CONFIG } from "../../../content/tuning";
import { vec } from "../../core/vec";
import { NO_INPUT } from "../../input";
import { PinballGame, type GameEvent } from "../game";

/** Put a ball on the ramp just above its exit, heading out, so it completes the ramp. */
function sendDownRampExit(game: PinballGame) {
  const ramp = game.sim.state.ramps[0];
  const ball = game.sim.addBall(vec(447, 600), vec(0, 1200));
  ball.layer = ramp.layer;
  return ball;
}

function stepUntil(game: PinballGame, ticks: number, stop: (events: GameEvent[]) => boolean = () => false) {
  const all: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) {
    const events = game.step(NO_INPUT);
    all.push(...events);
    if (stop(events)) break;
  }
  return all;
}

const madeRamp = (events: GameEvent[]) =>
  events.some((e) => e.type === "rampComplete" || e.type === "multiballStart" || e.type === "jackpot");

describe("multiball", () => {
  it("starts after three ramps, launches two more balls, and pays jackpots", () => {
    const game = new PinballGame(NEBULA_TABLE, DEFAULT_CONFIG, DEFAULT_RULES);
    game.sim.state.balls[0].pos = vec(-500, -500); // park the served ball out of the way

    const progress: GameEvent[] = [];
    for (let i = 0; i < 3; i++) {
      sendDownRampExit(game);
      progress.push(...stepUntil(game, 60, madeRamp));
    }
    expect(progress.filter((e) => e.type === "rampComplete").map((e) => e.type === "rampComplete" && e.count)).toEqual([1, 2]);
    expect(progress.some((e) => e.type === "multiballStart")).toBe(true);
    expect(game.status.multiballActive).toBe(true);

    // The extra balls get fired up the shooter lane, one at a time (the first one on
    // the same tick multiball starts).
    const launched = [...progress, ...stepUntil(game, 240)].filter((e) => e.type === "ballServed");
    expect(launched).toHaveLength(2);

    sendDownRampExit(game);
    const jackpot = stepUntil(game, 60, madeRamp);
    expect(jackpot.some((e) => e.type === "jackpot")).toBe(true);
  });

  it("fires a ball left waiting on the plunger instead of stalling", () => {
    // The served ball stays on the plunger the whole time here.
    const game = new PinballGame(NEBULA_TABLE, DEFAULT_CONFIG, DEFAULT_RULES);
    const events: GameEvent[] = [];
    for (let i = 0; i < 3; i++) {
      sendDownRampExit(game);
      events.push(...stepUntil(game, 60, madeRamp));
    }
    events.push(...stepUntil(game, 300));
    expect(events.filter((e) => e.type === "ballServed")).toHaveLength(2);
    expect(game.status.ballOnPlunger).toBe(false);
  });

  it("ends when only one ball is left, without costing a ball", () => {
    const game = new PinballGame(NEBULA_TABLE, DEFAULT_CONFIG, DEFAULT_RULES);
    for (let i = 0; i < 3; i++) {
      sendDownRampExit(game);
      stepUntil(game, 60, madeRamp);
    }
    stepUntil(game, 240);
    expect(game.sim.state.balls.length).toBeGreaterThan(2);

    // Drain all but one ball by dropping them into the centre drain.
    const balls = game.sim.state.balls;
    for (const b of balls.slice(1)) {
      b.layer = 0;
      b.pos = vec(241, 1480);
      b.vel = vec(0, 800);
    }
    stepUntil(game, 30);
    expect(game.sim.state.balls).toHaveLength(1);
    expect(game.status.multiballActive).toBe(false);
    expect(game.status.ballNumber).toBe(1);
    expect(game.status.phase).toBe("playing");
  });
});
