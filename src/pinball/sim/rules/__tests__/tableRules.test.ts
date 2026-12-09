import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "../../../content/rules";
import { DEFAULT_CONFIG } from "../../../content/tuning";
import { vec } from "../../core/vec";
import { capsule } from "../../geometry/builders";
import type { SimEvent } from "../../events";
import { NO_INPUT, type SimInput } from "../../input";
import { PinballSim } from "../../sim";
import type { TableDef } from "../../table";
import { TableRules } from "../tableRules";

const M = { restitution: 0.5, friction: 0 };
const seg = (x: number) => capsule(vec(x, 100), vec(x, 120), 3);

const TABLE: TableDef = {
  id: "rules-test",
  width: 1000,
  height: 1000,
  walls: [],
  flippers: [],
  plunger: { id: "plunger", x: -5000, width: 30, ledgeY: -5000, faceRise: 3, travel: 50, material: M },
  bumpers: [{ id: "bumper", center: vec(500, 500), radius: 20, material: M }],
  standups: [{ id: "standup", a: vec(0, 0), b: vec(10, 0), radius: 3, material: M }],
  rollovers: [
    { id: "top:0", shape: seg(100) },
    { id: "top:1", shape: seg(200) },
    { id: "top:2", shape: seg(300) },
    { id: "shooterExit", shape: seg(900) },
  ],
  dropBanks: [
    {
      id: "bank",
      targets: [
        { a: vec(600, 300), b: vec(620, 300) },
        { a: vec(640, 300), b: vec(660, 300) },
      ],
      radius: 3,
      material: M,
      dropMinImpact: 100,
    },
  ],
  kickbacks: [{ id: "kick", trigger: seg(50), launch: vec(0, -2000), startArmed: false }],
  rules: {
    laneGroups: [{ id: "top", rollovers: ["top:0", "top:1", "top:2"], laneChange: true }],
    kickbackArmedBy: [{ bankId: "bank", kickbackId: "kick" }],
    shooterExitSensor: "shooterExit",
    skillShotGroup: "top",
  },
};

const S = DEFAULT_RULES.score;

function setup(seed = 1) {
  const sim = new PinballSim(TABLE, DEFAULT_CONFIG);
  const rules = new TableRules(TABLE, DEFAULT_RULES, seed);
  rules.newBall();
  let tick = 0;
  const feed = (events: Omit<SimEvent, "tick">[], input: SimInput = NO_INPUT) => {
    tick++;
    return rules.apply(
      events.map((e) => ({ ...e, tick }) as SimEvent),
      input,
      { ...sim.state, tick },
      1,
    );
  };
  const sensor = (sensorId: string) => ({ type: "sensorEnter", ballId: 1, sensorId, vel: vec(0, 0) }) as const;
  return { sim, rules, feed, sensor, tick: () => tick };
}

const lights = (r: TableRules) => r.state(0).laneLights.get("top");

describe("scoring", () => {
  it("scores bumpers and standups by id", () => {
    const { rules, feed } = setup();
    feed([
      { type: "hit", ballId: 1, colliderId: "bumper", speed: 500 },
      { type: "hit", ballId: 1, colliderId: "standup", speed: 500 },
      { type: "hit", ballId: 1, colliderId: "some-wall", speed: 500 },
    ]);
    expect(rules.state(0).score).toBe(S.bumper + S.standup);
  });
});

describe("lane group", () => {
  it("lights lanes, then raises the multiplier and resets when all are lit", () => {
    const { rules, feed, sensor } = setup();
    feed([sensor("shooterExit")]);
    rules["skillShotLane"] = null; // keep the skill shot out of this test
    feed([sensor("top:0")]);
    feed([sensor("top:1")]);
    expect(lights(rules)).toEqual([true, true, false]);
    const out = feed([sensor("top:2")]);
    expect(out).toEqual([expect.objectContaining({ type: "lanesComplete", multiplier: 2 })]);
    expect(lights(rules)).toEqual([false, false, false]);
    expect(rules.state(0).multiplier).toBe(2);
    // Scores after that are doubled.
    const before = rules.state(0).score;
    feed([{ type: "hit", ballId: 1, colliderId: "bumper", speed: 500 }]);
    expect(rules.state(0).score - before).toBe(S.bumper * 2);
  });

  it("shifts lit lanes with the flipper buttons", () => {
    const { rules, feed, sensor } = setup();
    rules["skillShotLane"] = null;
    feed([sensor("top:0")]);
    feed([], { ...NO_INPUT, rightFlipper: true });
    expect(lights(rules)).toEqual([false, true, false]);
    feed([], { ...NO_INPUT, rightFlipper: true }); // still held: no further shift
    expect(lights(rules)).toEqual([false, true, false]);
    feed([]);
    feed([], { ...NO_INPUT, leftFlipper: true });
    feed([]);
    feed([], { ...NO_INPUT, leftFlipper: true });
    expect(lights(rules)).toEqual([false, false, true]); // wrapped around
  });
});

describe("skill shot", () => {
  it("pays out when the first lane reached is the flashing one", () => {
    const { rules, feed, sensor } = setup();
    const lane = rules.state(0).skillShotLane!;
    feed([sensor("shooterExit")]);
    const out = feed([sensor(`top:${lane}`)]);
    expect(out.some((e) => e.type === "skillShot")).toBe(true);
    expect(rules.state(0).skillShotLane).toBeNull();
  });

  it("misses if another lane is reached first", () => {
    const { rules, feed, sensor } = setup();
    const lane = rules.state(0).skillShotLane!;
    feed([sensor("shooterExit")]);
    feed([sensor(`top:${(lane + 1) % 3}`)]);
    const out = feed([sensor(`top:${lane}`)]);
    expect(out.some((e) => e.type === "skillShot")).toBe(false);
  });

  it("expires a few seconds after launch", () => {
    const { rules, feed, sensor } = setup();
    const lane = rules.state(0).skillShotLane!;
    feed([sensor("shooterExit")]);
    for (let i = 0; i < DEFAULT_RULES.skillShotTicks + 1; i++) feed([]);
    expect(feed([sensor(`top:${lane}`)]).some((e) => e.type === "skillShot")).toBe(false);
  });
});

describe("drop bank", () => {
  it("completing the bank scores, arms the kickback, and resets the targets later", () => {
    const { sim, rules, feed } = setup();
    const bank = sim.state.dropBanks[0];
    bank.down[0] = bank.down[1] = true; // as if both were knocked down
    const out = feed([
      { type: "targetDropped", bankId: "bank", index: 0 },
      { type: "targetDropped", bankId: "bank", index: 1 },
    ]);
    expect(out.map((e) => e.type)).toEqual(["bankComplete", "kickbackLit"]);
    expect(sim.state.kickbacks[0].armed).toBe(true);
    expect(rules.state(0).score).toBe(2 * S.dropTarget + S.dropBankComplete);
    for (let i = 0; i < DEFAULT_RULES.dropBankResetTicks + 1; i++) feed([]);
    expect(bank.resetPending).toBe(true); // the sim raises them on its next tick
  });
});

describe("ball save and bonus", () => {
  it("saves every drain shortly after launch, and relaunching doesn't extend it", () => {
    const { rules, feed, sensor, tick } = setup();
    expect(rules.trySaveBall(tick())).toBe(false); // not launched yet
    feed([sensor("shooterExit")]);
    expect(rules.state(tick()).ballSaveActive).toBe(true);
    expect(rules.trySaveBall(tick())).toBe(true);
    expect(rules.trySaveBall(tick())).toBe(true);
    for (let i = 0; i < DEFAULT_RULES.ballSaveTicks - 10; i++) feed([]);
    feed([sensor("shooterExit")]); // the saved ball is relaunched
    for (let i = 0; i < 20; i++) feed([]);
    expect(rules.trySaveBall(tick())).toBe(false);
  });

  it("stops saving once the timer runs out", () => {
    const { rules, feed, sensor, tick } = setup();
    feed([sensor("shooterExit")]);
    for (let i = 0; i < DEFAULT_RULES.ballSaveTicks + 1; i++) feed([]);
    expect(rules.trySaveBall(tick())).toBe(false);
  });

  it("awards bonus per switch times the multiplier at end of ball", () => {
    const { rules, feed } = setup();
    feed([{ type: "hit", ballId: 1, colliderId: "bumper", speed: 500 }]);
    feed([{ type: "hit", ballId: 1, colliderId: "bumper", speed: 500 }]);
    const before = rules.state(0).score;
    const bonus = rules.endOfBall(10);
    expect(bonus).toMatchObject({ type: "endOfBallBonus", points: 2 * S.bonusPerSwitch });
    expect(rules.state(0).score - before).toBe(2 * S.bonusPerSwitch);
  });
});
