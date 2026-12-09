import { describe, expect, it } from "vitest";
import { length, vec } from "../core/vec";
import type { RampDef } from "../elements/ramp";
import { capsule } from "../geometry/builders";
import { PLAYFIELD } from "../physics/layers";
import { run, testSim } from "./helpers";

/** A straight ramp climbing up-table from y=900 to y=500, over a playfield wall at y=650. */
const RAMP: RampDef = {
  id: "ramp",
  path: [vec(500, 900), vec(500, 700), vec(500, 500)],
  halfWidth: 20,
  wallRadius: 3,
  material: { restitution: 0.3, friction: 0.02 },
  gravityScale: 1.5,
};
const WALL_UNDER_RAMP = capsule(vec(400, 650), vec(600, 650), 3);

const rampSim = (gravity?: number) =>
  testSim([WALL_UNDER_RAMP], { extras: { ramps: [RAMP] }, config: gravity === undefined ? {} : { gravity } });

describe("ramp", () => {
  it("carries a strong shot over the playfield wall and drops it off at the exit", () => {
    const sim = rampSim();
    const ball = sim.addBall(vec(500, 960), vec(0, -2600));
    let rode = false;
    const events = [];
    for (let i = 0; i < 40; i++) {
      events.push(...sim.step({ leftFlipper: false, rightFlipper: false, plungerPull: 0 }));
      if (ball.layer !== PLAYFIELD) rode = true;
    }
    expect(rode).toBe(true);
    expect(events.some((e) => e.type === "sensorEnter" && e.sensorId === "ramp:exit")).toBe(true);
    expect(ball.layer).toBe(PLAYFIELD);
    expect(ball.pos.y).toBeLessThan(650); // it got past the wall underneath
  });

  it("lets a weak shot roll back out of the mouth onto the playfield", () => {
    const sim = rampSim();
    const ball = sim.addBall(vec(500, 960), vec(0, -900));
    const events = run(sim, 120);
    expect(events.some((e) => e.type === "sensorEnter" && e.sensorId === "ramp:exit")).toBe(false);
    expect(ball.layer).toBe(PLAYFIELD);
    expect(ball.pos.y).toBeGreaterThan(900);
  });

  it("lets playfield balls roll underneath it", () => {
    const sim = rampSim(0);
    const ball = sim.addBall(vec(300, 760), vec(1000, 0));
    run(sim, 40);
    expect(ball.pos.x).toBeGreaterThan(700);
    expect(ball.layer).toBe(PLAYFIELD);
  });
});

describe("ball-to-ball", () => {
  const NO_GRAVITY = { gravity: 0, linearDamping: 0 };

  it("a moving ball knocks a resting ball on", () => {
    const sim = testSim([], { config: NO_GRAVITY });
    const striker = sim.addBall(vec(300, 500), vec(1000, 0));
    const target = sim.addBall(vec(500, 500));
    run(sim, 30);
    expect(target.vel.x).toBeGreaterThan(800);
    expect(Math.abs(striker.vel.x)).toBeLessThan(200);
  });

  it("never leaves balls overlapping", () => {
    const sim = testSim([], { config: NO_GRAVITY });
    const a = sim.addBall(vec(300, 500), vec(3000, 0));
    const b = sim.addBall(vec(700, 500), vec(-3000, 0));
    for (let i = 0; i < 40; i++) {
      run(sim, 1);
      expect(length({ x: a.pos.x - b.pos.x, y: a.pos.y - b.pos.y })).toBeGreaterThan(a.radius * 2 - 1);
    }
  });

  it("balls on different layers pass through each other", () => {
    const sim = testSim([], { config: NO_GRAVITY });
    const a = sim.addBall(vec(300, 500), vec(1000, 0));
    const b = sim.addBall(vec(500, 500));
    b.layer = 1;
    run(sim, 30);
    expect(a.pos.x).toBeGreaterThan(600);
    expect(length(b.vel)).toBe(0);
  });
});
