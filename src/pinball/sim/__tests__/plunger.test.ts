import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../content/tuning";
import { PRACTICE_TABLE } from "../../content/tables/practice";
import { PinballSim } from "../sim";
import { run } from "./helpers";

const pull = (amount: number) => ({ leftFlipper: false, rightFlipper: false, plungerPull: amount });
const newSim = () => new PinballSim(PRACTICE_TABLE, DEFAULT_CONFIG);

describe("plunger", () => {
  it("serves a ball that sits still on the plunger", () => {
    const sim = newSim();
    const ball = sim.serveBall();
    const start = ball.pos;
    run(sim, 120);
    expect(ball.pos.x).toBeCloseTo(start.x, 0);
    expect(ball.pos.y).toBeCloseTo(start.y, 0);
  });

  it("leaves the ball in place while drawing back", () => {
    const sim = newSim();
    const ball = sim.serveBall();
    const restY = ball.pos.y;
    run(sim, 60, pull(1));
    expect(sim.state.plunger.offset).toBeCloseTo(PRACTICE_TABLE.plunger.travel);
    // The ball only drops the few mm from the face onto the ledge.
    expect(ball.pos.y - restY).toBeLessThan(PRACTICE_TABLE.plunger.faceRise + 0.5);
  });

  it("a full pull fires the ball out of the lane and around the top", () => {
    const sim = newSim();
    const ball = sim.serveBall();
    run(sim, 60, pull(1));
    let highest = ball.pos.y;
    for (let i = 0; i < 90; i++) {
      sim.step(pull(0));
      highest = Math.min(highest, ball.pos.y);
    }
    expect(highest).toBeLessThan(200);
    expect(ball.pos.x).toBeLessThan(PRACTICE_TABLE.plunger.x - 30); // left the lane
  });

  it("a weak pull lets the ball fall back so it can be plunged again", () => {
    const sim = newSim();
    const ball = sim.serveBall();
    const restY = ball.pos.y;
    run(sim, 10, pull(0.15));
    run(sim, 60 * 3, pull(0));
    expect(ball.pos.y).toBeCloseTo(restY, 0); // back on the plunger

    run(sim, 60, pull(1));
    let highest = ball.pos.y;
    for (let i = 0; i < 90; i++) {
      sim.step(pull(0));
      highest = Math.min(highest, ball.pos.y);
    }
    expect(highest).toBeLessThan(200);
  });

  it("launch strength scales with pull", () => {
    const peak = (amount: number) => {
      const sim = newSim();
      const ball = sim.serveBall();
      run(sim, 60, pull(amount));
      let speed = 0;
      for (let i = 0; i < 20; i++) {
        sim.step(pull(0));
        speed = Math.max(speed, -ball.vel.y);
      }
      return speed;
    };
    expect(peak(0.5)).toBeGreaterThan(peak(0.25));
    expect(peak(1)).toBeGreaterThan(peak(0.5));
  });
});
