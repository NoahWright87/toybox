import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "../../content/rules";
import { NEBULA_TABLE } from "../../content/tables/nebula";
import { DEFAULT_CONFIG } from "../../content/tuning";
import { secondsToTicks } from "../core/time";
import { vec } from "../core/vec";
import { NO_INPUT } from "../input";
import { PinballGame } from "../rules/game";
import { PinballSim } from "../sim";

/**
 * The very first thing a player does is plunge. Whatever strength they pick, and
 * even if they never touch the flippers, that must not cost them the ball.
 */

const PULLS = Array.from({ length: 29 }, (_, i) => 0.3 + i * 0.025);
const pull = (amount: number) => ({ ...NO_INPUT, plungerPull: amount });
const OUTLANES = new Set(["lower:outL", "lower:outR"]);

describe("launch safety (Nebula)", () => {
  it.each(PULLS.map((p) => [p.toFixed(3)]))("a %s pull never drops straight into an outlane", (amount) => {
    const sim = new PinballSim(NEBULA_TABLE, DEFAULT_CONFIG);
    sim.serveBall();
    for (let t = 0; t < 60; t++) sim.step(pull(Number(amount)));
    for (let t = 0; t < secondsToTicks(2); t++) {
      const outlane = sim.step(NO_INPUT).find((e) => e.type === "sensorEnter" && OUTLANES.has(e.sensorId));
      expect(outlane, `reached an outlane ${(t / 60).toFixed(2)}s after launch`).toBeUndefined();
    }
  });

  it.each(PULLS.map((p) => [p.toFixed(3)]))("a %s pull with no flipping still has ball 1 ten seconds later", (amount) => {
    const game = new PinballGame(NEBULA_TABLE, DEFAULT_CONFIG, DEFAULT_RULES);
    for (let t = 0; t < 60; t++) game.step(pull(Number(amount)));
    for (let t = 0; t < secondsToTicks(10); t++) game.step(NO_INPUT);
    expect(game.status.ballNumber).toBe(1);
  });

  it("turns a ball coming round the top away from the orbit", () => {
    const sim = new PinballSim(NEBULA_TABLE, DEFAULT_CONFIG);
    const ball = sim.addBall(vec(25, 200), vec(0, 600)); // dropping off the top arc on the left
    const soon = Array.from({ length: secondsToTicks(0.4) }, () => sim.step(NO_INPUT)).flat();
    expect(ball.pos.x).toBeGreaterThan(58); // deflected out into the playfield
    const later = Array.from({ length: secondsToTicks(2) }, () => sim.step(NO_INPUT)).flat();
    const spun = [...soon, ...later].some((e) => e.type === "sensorEnter" && e.sensorId === "spinner:orbit");
    expect(spun).toBe(false); // never went down the orbit
  });

  it("returns a ball falling back down the orbit to the playfield, not the outlane", () => {
    const sim = new PinballSim(NEBULA_TABLE, DEFAULT_CONFIG);
    const ball = sim.addBall(vec(28, 700), vec(0, 300)); // in the orbit lane, falling
    for (let t = 0; t < secondsToTicks(1.5); t++) sim.step(NO_INPUT);
    expect(ball.pos.x).toBeGreaterThan(40); // right of the outlane
  });
});
