import { describe, expect, it } from "vitest";
import { Rng } from "../core/rng";
import { fromAngle, length, scale, vec } from "../core/vec";
import { arc, capsule, polyline } from "../geometry/builders";
import { run, testSim } from "./helpers";

describe("ball on a floor", () => {
  it("falls, settles and stays at rest on the floor", () => {
    const sim = testSim([capsule(vec(0, 500), vec(1000, 500), 3)]);
    const ball = sim.addBall(vec(500, 100));
    run(sim, 60 * 5);
    expect(ball.pos.y).toBeCloseTo(500 - 3 - ball.radius, 0);
    expect(length(ball.vel)).toBeLessThan(5);
    // And it stays there: no creeping through the floor.
    run(sim, 60 * 10);
    expect(ball.pos.y).toBeCloseTo(500 - 3 - ball.radius, 0);
  });

  it("rolls down a slope and off its end", () => {
    const sim = testSim([capsule(vec(100, 300), vec(600, 500), 3)]);
    const ball = sim.addBall(vec(150, 250));
    run(sim, 60 * 3);
    expect(ball.pos.x).toBeGreaterThan(600);
  });

  it("reports hit events for real impacts but not for resting contact", () => {
    const sim = testSim([capsule(vec(0, 500), vec(1000, 500), 3)]);
    sim.addBall(vec(500, 100));
    const first = run(sim, 60 * 3).filter((e) => e.type === "hit");
    expect(first.length).toBeGreaterThan(0);
    const later = run(sim, 60 * 3).filter((e) => e.type === "hit");
    expect(later).toHaveLength(0);
  });
});

describe("tunneling", () => {
  it("never lets a ball at the speed cap pass through a thin wall, from any angle", () => {
    const rng = new Rng(7);
    for (let trial = 0; trial < 300; trial++) {
      // A zero-thickness wall along y = 500, no gravity so only the wall matters.
      const sim = testSim([capsule(vec(-5000, 500), vec(5000, 500), 0)], { config: { gravity: 0 } });
      const angle = rng.range(0.05, Math.PI - 0.05); // aimed downward at the wall
      const ball = sim.addBall(vec(500 + rng.range(-200, 200), 500 - rng.range(15, 300)), scale(fromAngle(angle), 1e6));
      run(sim, 30);
      expect(ball.pos.y).toBeLessThan(500);
    }
  });

  it("keeps fast random balls inside a closed box with a curved top", () => {
    const rng = new Rng(42);
    const box = [
      ...polyline([vec(100, 300), vec(100, 900), vec(900, 900), vec(900, 300)], 1),
      arc(vec(500, 300), 400, -180, 180, 1),
    ];
    const sim = testSim(box, { config: { linearDamping: 0 } });
    const balls = Array.from({ length: 20 }, () =>
      sim.addBall(vec(rng.range(150, 850), rng.range(300, 850)), scale(fromAngle(rng.range(0, 7)), rng.range(2000, 9000))),
    );
    for (let t = 0; t < 60 * 20; t++) {
      sim.step({ leftFlipper: false, rightFlipper: false, plungerPull: 0 });
      for (const b of balls) {
        expect(b.pos.x).toBeGreaterThan(100);
        expect(b.pos.x).toBeLessThan(900);
        expect(b.pos.y).toBeLessThan(900);
        expect(Math.hypot(b.pos.x - 500, b.pos.y - 300) < 400 || b.pos.y > 300).toBe(true);
      }
    }
  });
});

describe("drain", () => {
  it("removes a ball that falls off the bottom and reports it", () => {
    const sim = testSim([], { height: 400 });
    const ball = sim.addBall(vec(500, 100));
    const drains = run(sim, 60 * 3).filter((e) => e.type === "drain");
    expect(drains).toEqual([expect.objectContaining({ ballId: ball.id })]);
    expect(sim.state.balls).toHaveLength(0);
  });
});
