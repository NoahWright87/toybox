/**
 * Headless pinball simulation. Plays many balls on a table with the seeded bot and
 * prints stats. Usage:
 *   npm run pinball:sim -- [--table nebula] [--balls 200] [--seed 1] [--max-seconds 60]
 */
import { DEFAULT_CONFIG } from "../src/pinball/content/tuning";
import { DEFAULT_TABLE, TABLES } from "../src/pinball/content/tables";
import { AutoPlayer } from "../src/pinball/sim/autoplay";
import { TICKS_PER_SECOND } from "../src/pinball/sim/core/time";
import { PinballSim } from "../src/pinball/sim/sim";

function textArg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function arg(name: string, fallback: number): number {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : fallback;
}

const balls = arg("balls", 200);
const seed = arg("seed", 1);
const maxTicks = arg("max-seconds", 60) * TICKS_PER_SECOND;
const tableName = textArg("table");
const table = tableName ? TABLES[tableName] : DEFAULT_TABLE;
if (!table) throw new Error(`unknown table "${tableName}"; try: ${Object.keys(TABLES).join(", ")}`);

let drained = 0;
let timedOut = 0;
let escaped = 0;
let totalTicks = 0;
let maxSpeed = 0;
const hitCounts = new Map<string, number>();
const started = process.hrtime.bigint();

for (let n = 0; n < balls; n++) {
  const sim = new PinballSim(table, DEFAULT_CONFIG);
  const bot = new AutoPlayer(seed * 100_000 + n);
  const ball = sim.serveBall();
  let t = 0;
  for (; t < maxTicks; t++) {
    const events = sim.step(bot.next(sim.state));
    maxSpeed = Math.max(maxSpeed, Math.hypot(ball.vel.x, ball.vel.y));
    for (const e of events) {
      if (e.type === "hit") {
        const group = e.colliderId.split(":")[0];
        hitCounts.set(group, (hitCounts.get(group) ?? 0) + 1);
      }
    }
    if (events.some((e) => e.type === "drain")) break;
    if (ball.pos.x < 0 || ball.pos.x > table.width || ball.pos.y < 0) {
      escaped++;
      console.error(`ESCAPE ball ${n} tick ${t} at (${ball.pos.x.toFixed(1)}, ${ball.pos.y.toFixed(1)})`);
      break;
    }
  }
  totalTicks += t;
  if (t >= maxTicks) timedOut++;
  else if (sim.state.balls.length === 0) drained++;
}

const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
const simSeconds = totalTicks / TICKS_PER_SECOND;
const substeps = new PinballSim(table, DEFAULT_CONFIG).substeps;

console.log(`table          ${table.id}`);
console.log(`balls          ${balls} (seed ${seed})`);
console.log(`drained        ${drained}`);
console.log(`timed out      ${timedOut}  (still in play after ${maxTicks / TICKS_PER_SECOND}s)`);
console.log(`ESCAPED        ${escaped}`);
console.log(`avg ball life  ${(simSeconds / balls).toFixed(1)}s`);
console.log(`max speed      ${maxSpeed.toFixed(0)} mm/s (cap ${DEFAULT_CONFIG.speedCap})`);
console.log(`substeps/tick  ${substeps}`);
console.log(`perf           ${simSeconds.toFixed(0)} sim-seconds in ${(elapsedMs / 1000).toFixed(2)}s ` +
  `(${(simSeconds / (elapsedMs / 1000)).toFixed(0)}× real time)`);
console.log("hits by group:");
for (const [group, count] of [...hitCounts].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${group.padEnd(14)} ${count}`);
}
process.exit(escaped > 0 ? 1 : 0);
