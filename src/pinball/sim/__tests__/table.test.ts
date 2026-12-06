import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "../../content/tuning";
import { PRACTICE_TABLE } from "../../content/tables/practice";
import { AutoPlayer } from "../autoplay";
import { PinballSim } from "../sim";

const MAX_TICKS_PER_BALL = 60 * 60;

/** Play a ball to drain (or time out) with the bot, checking it never leaves the table. */
function playBall(seed: number) {
  const sim = new PinballSim(PRACTICE_TABLE, DEFAULT_CONFIG);
  const bot = new AutoPlayer(seed);
  const ball = sim.serveBall();
  const { width } = PRACTICE_TABLE;
  for (let t = 0; t < MAX_TICKS_PER_BALL; t++) {
    const events = sim.step(bot.next(sim.state));
    if (events.some((e) => e.type === "drain")) return { drained: true, ticks: t };
    if (ball.pos.x < 0 || ball.pos.x > width || ball.pos.y < 0) {
      throw new Error(`ball escaped at tick ${t}: ${JSON.stringify(ball.pos)} (seed ${seed})`);
    }
  }
  return { drained: false, ticks: MAX_TICKS_PER_BALL };
}

describe("practice table", () => {
  it("keeps the ball on the table through many bot games", () => {
    const results = Array.from({ length: 40 }, (_, seed) => playBall(seed + 1));
    expect(results.filter((r) => r.drained).length).toBeGreaterThan(20);
  });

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
