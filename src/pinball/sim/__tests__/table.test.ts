import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../content/tuning";
import { TABLES } from "../../content/tables";
import { PRACTICE_TABLE } from "../../content/tables/practice";
import { isBallOnPlunger } from "../entities/plunger";
import type { TableDef } from "../table";
import { AutoPlayer } from "../autoplay";
import { PinballSim } from "../sim";

const MAX_TICKS_PER_BALL = 60 * 60;

const STUCK_TICKS = 60 * 5;

/**
 * Play a ball to drain (or time out) with the bot. Fails if the ball ever leaves the
 * table, or sits motionless for 5 s anywhere but the plunger (a dead spot in the
 * table's geometry).
 */
function playBall(table: TableDef, seed: number) {
  const sim = new PinballSim(table, DEFAULT_CONFIG);
  const bot = new AutoPlayer(seed);
  const ball = sim.serveBall();
  let still = 0;
  for (let t = 0; t < MAX_TICKS_PER_BALL; t++) {
    const events = sim.step(bot.next(sim.state));
    if (events.some((e) => e.type === "drain")) return { drained: true, ticks: t };
    if (ball.pos.x < 0 || ball.pos.x > table.width || ball.pos.y < 0) {
      throw new Error(`ball escaped at tick ${t}: ${JSON.stringify(ball.pos)} (seed ${seed})`);
    }
    const resting = Math.hypot(ball.vel.x, ball.vel.y) < 15 && !isBallOnPlunger(table.plunger, ball);
    still = resting ? still + 1 : 0;
    if (still > STUCK_TICKS) {
      throw new Error(`ball stuck at ${Math.round(ball.pos.x)},${Math.round(ball.pos.y)} (seed ${seed})`);
    }
  }
  return { drained: false, ticks: MAX_TICKS_PER_BALL };
}

describe.each(Object.entries(TABLES))("%s table", (_name, table) => {
  it("keeps the ball on the table, with no dead spots, through many bot games", () => {
    const results = Array.from({ length: 25 }, (_, seed) => playBall(table, seed + 1));
    expect(results.filter((r) => r.drained).length).toBeGreaterThan(15);
  });
});

describe("determinism", () => {

  it("is deterministic: same seed, same game", () => {
    const record = () => {
      const sim = new PinballSim(PRACTICE_TABLE, DEFAULT_CONFIG);
      const bot = new AutoPlayer(99);
      sim.serveBall();
      const trace: string[] = [];
      for (let t = 0; t < 60 * 20; t++) {
        sim.step(bot.next(sim.state));
        trace.push(sim.state.balls.map((b) => `${b.pos.x},${b.pos.y},${b.vel.x},${b.vel.y}`).join(";"));
      }
      return trace;
    };
    expect(record()).toEqual(record());
  });
});
