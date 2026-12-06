import { describe, expect, it } from "vitest";
import { vec } from "../core/vec";
import type { FlipperDef } from "../entities/flipper";
import { capsule } from "../geometry/builders";
import { run, testSim } from "./helpers";

const DEG = Math.PI / 180;

const leftFlipper: FlipperDef = {
  id: "flipper:left",
  side: "left",
  pivot: vec(300, 700),
  length: 72,
  baseRadius: 12,
  tipRadius: 6,
  restAngle: 30 * DEG,
  upAngle: -28 * DEG,
  material: { restitution: 0.3, friction: 0.1 },
};

const HOLD = { leftFlipper: true, rightFlipper: false, plungerPull: 0 };
const RELEASE = { leftFlipper: false, rightFlipper: false, plungerPull: 0 };

describe("flipper", () => {
  it("swings up while held and falls back when released", () => {
    const sim = testSim([], { flippers: [leftFlipper] });
    const flipper = sim.state.flippers[0];
    run(sim, 10, HOLD);
    expect(flipper.angle).toBeCloseTo(leftFlipper.upAngle);
    run(sim, 20, RELEASE);
    expect(flipper.angle).toBeCloseTo(leftFlipper.restAngle);
  });

  it("launches a ball resting on it hard and upward", () => {
    const sim = testSim([], { flippers: [leftFlipper] });
    // Drop the ball onto the middle of the flipper and let it settle-ish.
    const ball = sim.addBall(vec(345, 650));
    run(sim, 8);
    expect(ball.pos.y).toBeLessThan(720); // caught by the flipper
    run(sim, 1, HOLD);
    run(sim, 6, HOLD);
    expect(ball.vel.y).toBeLessThan(-1500);
  });

  it("cradles a ball when held up", () => {
    // An inlane guide meeting the pivot, forming the V a held ball rests in.
    const sim = testSim([capsule(vec(220, 630), vec(296, 692), 3)], { flippers: [leftFlipper] });
    run(sim, 10, HOLD);
    const ball = sim.addBall(vec(320, 600));
    run(sim, 60 * 4, HOLD);
    expect(sim.state.balls).toContain(ball);
    expect(Math.hypot(ball.vel.x, ball.vel.y)).toBeLessThan(10);
  });

  it("can't shove a ball through a wall it pins the ball against", () => {
    // A wall just above the flipper's swing; the ball is trapped between them.
    const sim = testSim([capsule(vec(250, 640), vec(420, 640), 0)], {
      flippers: [leftFlipper],
      config: { gravity: 0 },
    });
    const ball = sim.addBall(vec(350, 640 + 14));
    for (let i = 0; i < 5; i++) {
      run(sim, 10, HOLD);
      run(sim, 10, RELEASE);
      expect(ball.pos.y).toBeGreaterThan(640);
    }
  });

  it("reports flipper hits so rules can react", () => {
    const sim = testSim([], { flippers: [leftFlipper] });
    sim.addBall(vec(345, 650));
    const hits = run(sim, 60).filter((e) => e.type === "hit");
    expect(hits.some((h) => h.type === "hit" && h.colliderId === "flipper:left")).toBe(true);
  });
});
