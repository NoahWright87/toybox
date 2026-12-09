import { describe, expect, it } from "vitest";
import { length, vec } from "../core/vec";
import { resetDropBank } from "../elements/dropTargets";
import { slingKickId } from "../elements/simpleElements";
import { capsule } from "../geometry/builders";
import { run, testSim } from "./helpers";

const NO_GRAVITY = { gravity: 0, linearDamping: 0 };
const RUBBER = { restitution: 0.6, friction: 0.05 };

describe("pop bumper", () => {
  it("kicks even a gentle ball away hard", () => {
    const sim = testSim([], {
      config: NO_GRAVITY,
      extras: {
        bumpers: [{ id: "bumper", center: vec(500, 500), radius: 25, material: { ...RUBBER, kick: 1800, kickMinImpact: 30 } }],
      },
    });
    const ball = sim.addBall(vec(500, 400), vec(0, 300));
    const hits = run(sim, 60).filter((e) => e.type === "hit" && e.colliderId === "bumper");
    expect(hits).toHaveLength(1);
    expect(ball.vel.y).toBeLessThan(-1700);
  });
});

describe("slingshot", () => {
  const sling = {
    id: "sling",
    a: vec(400, 400),
    b: vec(400, 600),
    c: vec(300, 600),
    radius: 3,
    material: RUBBER,
    kickMaterial: { ...RUBBER, kick: 1500, kickMinImpact: 200 },
  };

  it("kicks off its active face", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { slingshots: [sling] } });
    const ball = sim.addBall(vec(500, 500), vec(-600, 0));
    const hits = run(sim, 40).filter((e) => e.type === "hit");
    expect(hits.map((h) => h.type === "hit" && h.colliderId)).toContain(slingKickId(sling));
    expect(ball.vel.x).toBeGreaterThan(1400);
  });

  it("only bounces off its other faces", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { slingshots: [sling] } });
    const ball = sim.addBall(vec(350, 700), vec(0, -600));
    run(sim, 40);
    expect(ball.vel.y).toBeGreaterThan(0);
    expect(length(ball.vel)).toBeLessThan(600);
  });
});

describe("one-way gate", () => {
  const gate = { id: "gate", shape: capsule(vec(0, 500), vec(1000, 500), 2), material: RUBBER, oneWay: vec(0, -1) };

  it("lets the ball through travelling the allowed way", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { walls: [gate] } });
    const ball = sim.addBall(vec(500, 600), vec(0, -800));
    run(sim, 30);
    expect(ball.pos.y).toBeLessThan(450);
  });

  it("blocks the ball coming back", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { walls: [gate] } });
    const ball = sim.addBall(vec(500, 400), vec(0, 800));
    run(sim, 30);
    expect(ball.pos.y).toBeLessThan(500);
    expect(ball.vel.y).toBeLessThan(0);
  });
});

describe("rollover", () => {
  it("reports enter and exit once as a ball rolls across, even very fast", () => {
    for (const speed of [200, 5900]) {
      const sim = testSim([], {
        config: NO_GRAVITY,
        extras: { rollovers: [{ id: "lane", shape: capsule(vec(500, 300), vec(500, 340), 3) }] },
      });
      sim.addBall(vec(200, 320), vec(speed, 0));
      const events = run(sim, Math.ceil((600 / speed) * 60) + 5);
      expect(events.filter((e) => e.type === "sensorEnter" && e.sensorId === "lane")).toHaveLength(1);
      expect(events.filter((e) => e.type === "sensorExit" && e.sensorId === "lane")).toHaveLength(1);
    }
  });
});

describe("drop targets", () => {
  const bank = {
    id: "bank",
    targets: [{ a: vec(480, 500), b: vec(520, 500) }],
    radius: 4,
    material: RUBBER,
    dropMinImpact: 300,
  };

  it("drops on a firm hit and lets the ball through afterwards", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { dropBanks: [bank] } });
    const ball = sim.addBall(vec(500, 400), vec(0, 800));
    const events = run(sim, 10);
    expect(events.some((e) => e.type === "targetDropped")).toBe(true);
    expect(sim.state.dropBanks[0].down).toEqual([true]);
    expect(ball.vel.y).toBeLessThan(0); // the hit itself still bounces the ball
    ball.vel = vec(0, 800);
    run(sim, 20);
    expect(ball.pos.y).toBeGreaterThan(520);
  });

  it("ignores a soft touch", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { dropBanks: [bank] } });
    sim.addBall(vec(500, 450), vec(0, 100));
    run(sim, 60);
    expect(sim.state.dropBanks[0].down).toEqual([false]);
  });

  it("waits for a ball to move out of the way before resetting", () => {
    const sim = testSim([], { config: NO_GRAVITY, extras: { dropBanks: [bank] } });
    const ball = sim.addBall(vec(500, 400), vec(0, 800));
    run(sim, 10);
    ball.pos = vec(500, 500); // sitting where the target was
    ball.vel = vec(0, 0);
    resetDropBank(sim.state.dropBanks[0]);
    run(sim, 5);
    expect(sim.state.dropBanks[0].down).toEqual([true]);
    ball.pos = vec(800, 800);
    run(sim, 2);
    expect(sim.state.dropBanks[0].down).toEqual([false]);
  });
});

describe("spinner", () => {
  it("spins when the ball passes through, scores spins, and slows to a stop", () => {
    const sim = testSim([], {
      config: NO_GRAVITY,
      extras: { spinners: [{ id: "spin", a: vec(450, 500), b: vec(550, 500) }] },
    });
    sim.addBall(vec(500, 700), vec(0, -2000));
    const events = run(sim, 60 * 8);
    const spins = events.filter((e) => e.type === "spinnerSpin").length;
    expect(spins).toBeGreaterThan(5);
    expect(sim.state.spinners[0].omega).toBe(0);
  });

  it("a faster ball spins it more", () => {
    const spinsAt = (speed: number) => {
      const sim = testSim([], {
        config: NO_GRAVITY,
        extras: { spinners: [{ id: "spin", a: vec(450, 500), b: vec(550, 500) }] },
      });
      sim.addBall(vec(500, 700), vec(0, -speed));
      return run(sim, 60 * 8).filter((e) => e.type === "spinnerSpin").length;
    };
    expect(spinsAt(3000)).toBeGreaterThan(spinsAt(1000));
  });
});

describe("kickback", () => {
  const kickback = (startArmed: boolean) => ({
    kickbacks: [{ id: "kick", trigger: capsule(vec(450, 800), vec(550, 800), 4), launch: vec(0, -2500), startArmed }],
  });

  it("fires the ball back up when armed, then disarms", () => {
    const sim = testSim([], { extras: kickback(true) });
    const ball = sim.addBall(vec(500, 700));
    const events = run(sim, 30);
    expect(events.filter((e) => e.type === "kickback")).toHaveLength(1);
    expect(ball.vel.y).toBeLessThan(-1500);
    expect(sim.state.kickbacks[0].armed).toBe(false);
  });

  it("does nothing when not armed", () => {
    const sim = testSim([], { extras: kickback(false) });
    const ball = sim.addBall(vec(500, 700));
    run(sim, 30);
    expect(ball.vel.y).toBeGreaterThan(0);
  });
});

describe("one-way gate made of many pieces", () => {
  it("never lets a ball through the walls around it (a drawn gate is many short segments)", () => {
    // A shooter-lane-like channel: walls at x=482 and x=520, a slanted gate across the top.
    const lane = [capsule(vec(482, 380), vec(482, 900), 3), capsule(vec(520, 0), vec(520, 900), 3)];
    const a = vec(482, 380);
    const b = vec(520, 340);
    const pieces = 8;
    const up = (() => {
      const d = { x: b.x - a.x, y: b.y - a.y };
      const n = { x: d.y, y: -d.x };
      const len = Math.hypot(n.x, n.y);
      return vec(n.x / len, n.y / len);
    })();
    const gate = Array.from({ length: pieces }, (_, i) => ({
      id: `gate:${i}`,
      shape: capsule(
        vec(a.x + ((b.x - a.x) * i) / pieces, a.y + ((b.y - a.y) * i) / pieces),
        vec(a.x + ((b.x - a.x) * (i + 1)) / pieces, a.y + ((b.y - a.y) * (i + 1)) / pieces),
        2,
      ),
      material: RUBBER,
      oneWay: up,
    }));
    for (let i = 0; i < 40; i++) {
      const sim = testSim(lane, { extras: { walls: gate } });
      const ball = sim.addBall(vec(490 + (i % 20) * 1.1, 800), vec(0, -1500 - i * 60));
      for (let t = 0; t < 180; t++) {
        sim.step({ leftFlipper: false, rightFlipper: false, plungerPull: 0 });
        expect(ball.pos.x, `launch ${i} escaped at tick ${t}`).toBeLessThan(520);
      }
    }
  });
});
