import { vec, type Vec2 } from "../core/vec";
import { capsule } from "../geometry/builders";
import type { CapsuleShape } from "../geometry/shapes";
import { createCollider, STATIC, updateCollider } from "../physics/collider";
import type { Collider, Material } from "../physics/types";

/**
 * The shooter. The ball sits on a fixed ledge at `ledgeY`. The plunger face rests
 * a little above the ledge; pulling drops the face below the ledge (the ball stays
 * put on the ledge), and releasing drives the face up through it into the ball.
 */
export interface PlungerDef {
  readonly id: string;
  /** Centre line of the shooter lane. */
  readonly x: number;
  /** Width of the plunger face / ledge. */
  readonly width: number;
  /** y of the ledge the ball rests on. */
  readonly ledgeY: number;
  /** How far the face rests above the ledge. */
  readonly faceRise: number;
  /** How far below its rest position the face retracts at full pull. */
  readonly travel: number;
  readonly material: Material;
}

export type PlungerPhase = "idle" | "pulling" | "firing";

export interface PlungerState {
  readonly def: PlungerDef;
  phase: PlungerPhase;
  /** Distance the face is below its rest position (0 = at rest). */
  offset: number;
  /** Face speed while firing (mm/s, upward). */
  fireSpeed: number;
  readonly face: Collider;
  readonly ledge: Collider;
}

const FACE_RADIUS = 2;

const faceY = (def: PlungerDef, offset: number): number => def.ledgeY - def.faceRise + offset;

function faceShape(def: PlungerDef, offset: number): CapsuleShape {
  const y = faceY(def, offset);
  const half = def.width / 2 - FACE_RADIUS;
  return capsule(vec(def.x - half, y), vec(def.x + half, y), FACE_RADIUS);
}

export function createPlunger(def: PlungerDef): PlungerState {
  const half = def.width / 2 - FACE_RADIUS;
  const ledgeShape = capsule(vec(def.x - half, def.ledgeY), vec(def.x + half, def.ledgeY), FACE_RADIUS);
  return {
    def,
    phase: "idle",
    offset: 0,
    fireSpeed: 0,
    face: createCollider(`${def.id}:face`, faceShape(def, 0), def.material, STATIC),
    ledge: createCollider(`${def.id}:ledge`, ledgeShape, def.material, STATIC),
  };
}

/** How far back the plunger is drawn, 0–1. */
export const plungerPull = (p: PlungerState): number => p.offset / p.def.travel;

/**
 * `pull` is the player's requested draw (0–1). Any pull > 0 draws the plunger back
 * (at most `pullSpeed`); letting go (pull = 0) fires it with strength proportional
 * to how far back it was.
 */
export function stepPlunger(p: PlungerState, pull: number, dt: number, pullSpeed: number, fireSpeed: number): void {
  const clamped = Math.min(1, Math.max(0, pull));
  let velocityY = 0;

  if (p.phase === "firing") {
    p.offset = Math.max(0, p.offset - p.fireSpeed * dt);
    velocityY = -p.fireSpeed;
    if (p.offset === 0) p.phase = "idle";
  } else if (clamped > 0) {
    p.phase = "pulling";
    const target = clamped * p.def.travel;
    const step = Math.min(Math.abs(target - p.offset), pullSpeed * dt);
    const dir = Math.sign(target - p.offset);
    p.offset += dir * step;
    velocityY = (dir * step) / dt;
  } else if (p.phase === "pulling") {
    p.phase = "firing";
    p.fireSpeed = fireSpeed * plungerPull(p);
  }

  updateCollider(p.face, faceShape(p.def, p.offset), { kind: "translating", velocity: vec(0, velocityY) });
}

/** True when the ball is sitting (nearly still) in the shooter lane, ready to plunge. */
export function isBallOnPlunger(def: PlungerDef, ball: { pos: Vec2; vel: Vec2; radius: number }): boolean {
  const inLane = Math.abs(ball.pos.x - def.x) < def.width / 2;
  const nearLedge = ball.pos.y > def.ledgeY - def.faceRise - ball.radius * 3;
  return inLane && nearLedge && Math.hypot(ball.vel.x, ball.vel.y) < 20;
}

/** Where a freshly served ball sits: on the plunger face at rest. */
export const plungerBallRest = (def: PlungerDef, ballRadius: number) =>
  vec(def.x, faceY(def, 0) - FACE_RADIUS - ballRadius);
