import { TICK_SECONDS, type Tick } from "./core/time";
import { ZERO, type Vec2 } from "./core/vec";
import type { SimConfig } from "./config";
import { createFlipper, flipperMaxSurfaceSpeed, stepFlipper, type FlipperState } from "./entities/flipper";
import { createPlunger, plungerBallRest, stepPlunger, type PlungerState } from "./entities/plunger";
import type { SimEvent } from "./events";
import type { SimInput } from "./input";
import { createCollider } from "./physics/collider";
import { collideBall } from "./physics/collide";
import { integrateBall } from "./physics/integrate";
import type { Ball, Collider } from "./physics/types";
import type { TableDef } from "./table";

/** Read-only view of the world for renderers and rules. */
export interface SimState {
  readonly tick: Tick;
  readonly balls: readonly Ball[];
  readonly flippers: readonly FlipperState[];
  readonly plunger: PlungerState;
  readonly walls: readonly Collider[];
}

/**
 * The pinball simulation. Deterministic: the same table, config and input
 * sequence always produce the same state. Call `step` once per tick.
 */
export class PinballSim {
  private tick: Tick = 0;
  private nextBallId = 1;
  private readonly balls: Ball[] = [];
  private readonly flippers: FlipperState[];
  private readonly plunger: PlungerState;
  private readonly walls: Collider[];
  private readonly movingColliders: Collider[];
  private readonly staticColliders: Collider[];
  readonly substeps: number;

  constructor(
    readonly table: TableDef,
    readonly config: SimConfig,
  ) {
    this.walls = table.walls.map((w) => createCollider(w.id, w.shape, w.material));
    this.flippers = table.flippers.map(createFlipper);
    this.plunger = createPlunger(table.plunger);
    this.movingColliders = [...this.flippers.map((f) => f.collider), this.plunger.face];
    this.staticColliders = [...this.walls, this.plunger.ledge];
    this.substeps = substepCount(table, config);
  }

  get state(): SimState {
    return {
      tick: this.tick,
      balls: this.balls,
      flippers: this.flippers,
      plunger: this.plunger,
      walls: this.walls,
    };
  }

  /** Put a new ball on the plunger. */
  serveBall(): Ball {
    return this.addBall(plungerBallRest(this.table.plunger, this.config.ballRadius));
  }

  /** Drop a ball anywhere (tests, debug tools). */
  addBall(pos: Vec2, vel: Vec2 = ZERO): Ball {
    const ball: Ball = { id: this.nextBallId++, pos, vel, radius: this.config.ballRadius };
    this.balls.push(ball);
    return ball;
  }

  step(input: SimInput): SimEvent[] {
    const tick = ++this.tick;
    const hits = new HitCollector();
    const dt = TICK_SECONDS / this.substeps;

    for (let s = 0; s < this.substeps; s++) {
      this.stepMovingParts(input, dt);
      for (const ball of this.balls) this.stepBall(ball, dt, hits);
    }

    return [...hits.toEvents(tick), ...this.removeDrained(tick)];
  }

  private stepMovingParts(input: SimInput, dt: number): void {
    const { flipperUpSpeed, flipperDownSpeed, plungerPullSpeed, plungerFireSpeed } = this.config;
    for (const flipper of this.flippers) {
      const pressed = flipper.def.side === "left" ? input.leftFlipper : input.rightFlipper;
      stepFlipper(flipper, pressed, dt, flipperUpSpeed, flipperDownSpeed);
    }
    stepPlunger(this.plunger, input.plungerPull, dt, plungerPullSpeed, plungerFireSpeed);
  }

  private stepBall(ball: Ball, dt: number, hits: HitCollector): void {
    const c = this.config;
    integrateBall(ball, dt, c.gravity, c.linearDamping, c.speedCap);
    collideBall(ball, this.movingColliders, this.staticColliders, c.contactIterations, c.restingSpeed, (id, speed) => {
      if (speed >= c.hitEventMinSpeed) hits.add(ball.id, id, speed);
    });
  }

  private removeDrained(tick: Tick): SimEvent[] {
    const events: SimEvent[] = [];
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];
      if (ball.pos.y - ball.radius > this.table.height) {
        this.balls.splice(i, 1);
        events.unshift({ type: "drain", tick, ballId: ball.id });
      }
    }
    return events;
  }
}

/**
 * Enough substeps that nothing moves more than `substepFraction` of a ball radius
 * relative to any surface per substep, even at the speed cap against a flipper tip
 * swinging the other way. That's what makes tunneling impossible: to pass through a
 * wall the ball centre would have to cross it, which needs a full radius of travel.
 */
function substepCount(table: TableDef, c: SimConfig): number {
  const maxOmega = Math.max(c.flipperUpSpeed, c.flipperDownSpeed);
  const flipperSpeed = Math.max(0, ...table.flippers.map((f) => flipperMaxSurfaceSpeed(f, maxOmega)));
  const surfaceSpeed = Math.max(flipperSpeed, c.plungerFireSpeed, c.plungerPullSpeed);
  const travelPerTick = (c.speedCap + surfaceSpeed) * TICK_SECONDS;
  return Math.max(1, Math.ceil(travelPerTick / (c.ballRadius * c.substepFraction)));
}

/** Collapses repeat contacts within one tick into one hit at the hardest impact. */
class HitCollector {
  private readonly hits = new Map<string, { ballId: number; colliderId: string; speed: number }>();

  add(ballId: number, colliderId: string, speed: number): void {
    const key = `${ballId}|${colliderId}`;
    const prev = this.hits.get(key);
    if (!prev) this.hits.set(key, { ballId, colliderId, speed });
    else if (speed > prev.speed) prev.speed = speed;
  }

  toEvents(tick: Tick): SimEvent[] {
    return [...this.hits.values()].map((h) => ({ type: "hit" as const, tick, ...h }));
  }
}
