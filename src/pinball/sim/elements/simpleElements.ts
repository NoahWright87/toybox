import type { Vec2 } from "../core/vec";
import { capsule, post } from "../geometry/builders";
import type { Shape } from "../geometry/shapes";
import { createCollider } from "../physics/collider";
import { createSensor } from "../physics/sensor";
import type { Material } from "../physics/types";
import type { Element } from "./element";

/**
 * Elements with no behaviour of their own: they are geometry plus an id that rules
 * score against. Their materials (including any kick) come from the table.
 */

/** Pop bumper: a round post whose material kicks the ball away. */
export interface PopBumperDef {
  readonly id: string;
  readonly center: Vec2;
  readonly radius: number;
  readonly material: Material;
}

export const createPopBumper = (def: PopBumperDef): Element => ({
  colliders: [createCollider(def.id, post(def.center, def.radius), def.material)],
  sensors: [],
});

/**
 * Slingshot: a rubber triangle. The edge from `a` to `b` is the kicker (it faces the
 * field); the other two edges are plain rubber.
 */
export interface SlingshotDef {
  readonly id: string;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly c: Vec2;
  readonly radius: number;
  readonly material: Material;
  readonly kickMaterial: Material;
}

export const slingKickId = (def: SlingshotDef) => `${def.id}:kick`;

export const createSlingshot = (def: SlingshotDef): Element => ({
  colliders: [
    createCollider(slingKickId(def), capsule(def.a, def.b, def.radius), def.kickMaterial),
    createCollider(`${def.id}:side0`, capsule(def.b, def.c, def.radius), def.material),
    createCollider(`${def.id}:side1`, capsule(def.c, def.a, def.radius), def.material),
  ],
  sensors: [],
});

/** Standup target: a fixed target that scores when hit. */
export interface StandupDef {
  readonly id: string;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly radius: number;
  readonly material: Material;
}

export const createStandup = (def: StandupDef): Element => ({
  colliders: [createCollider(def.id, capsule(def.a, def.b, def.radius), def.material)],
  sensors: [],
});

/** Rollover switch: the ball rolls over it; rules light lanes from it. */
export interface RolloverDef {
  readonly id: string;
  readonly shape: Shape;
  /** Optional text printed on the playfield insert (e.g. a lane letter). */
  readonly label?: string;
}

export const createRollover = (def: RolloverDef): Element => ({
  colliders: [],
  sensors: [createSensor(def.id, def.shape)],
});
