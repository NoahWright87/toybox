/**
 * The table document: a plain-JSON description of a pinball table. It is what the
 * editor edits, what gets saved as a Doors file, what "Export" downloads, and what
 * official tables in content/tables/ are. `compileTable` turns it into the sim's
 * TableDef.
 *
 * Units are mm, y down, origin at the table's top-left. Angles are degrees, measured
 * like Math.atan2 (0° = right, 90° = down).
 */

export const TABLE_FORMAT = "toybox-pinball-table";
export const TABLE_VERSION = 1;

export interface DocPoint {
  readonly x: number;
  readonly y: number;
  /** A sharp corner. Without it the path curves smoothly through this point. */
  readonly corner?: boolean;
}

/** Named materials for walls and posts (resolved by the content library). */
export type WallMaterial = "wall" | "rubber";

export interface WallItem {
  readonly kind: "wall";
  readonly id: string;
  /** Path the wall follows. The first and last points are always ends (corners). */
  readonly points: readonly DocPoint[];
  /** Half the wall's thickness. */
  readonly radius: number;
  readonly material: WallMaterial;
  /**
   * Makes the wall a one-way gate. Balls may pass travelling toward this side of the
   * path (seen walking from the first point to the last) and are blocked coming back.
   */
  readonly oneWay?: "left" | "right";
}

/** An exact circular arc wall (e.g. the round top of a table). */
export interface ArcItem {
  readonly kind: "arc";
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly startDeg: number;
  /** Clockwise on screen, > 0. */
  readonly sweepDeg: number;
  readonly radius: number;
  readonly material: WallMaterial;
}

export interface PostItem {
  readonly kind: "post";
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface BumperItem {
  readonly kind: "bumper";
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** Rubber triangle; the edge from `a` to `b` is the kicker facing the field. */
export interface SlingshotItem {
  readonly kind: "slingshot";
  readonly id: string;
  readonly a: DocPoint;
  readonly b: DocPoint;
  readonly c: DocPoint;
}

export interface StandupItem {
  readonly kind: "standup";
  readonly id: string;
  readonly a: DocPoint;
  readonly b: DocPoint;
}

/** `count` drop targets evenly spaced along the line from `a` to `b`. */
export interface DropBankItem {
  readonly kind: "dropBank";
  readonly id: string;
  readonly a: DocPoint;
  readonly b: DocPoint;
  readonly count: number;
}

/** A switch the ball rolls over. Rollovers sharing a `group` light up as a set. */
export interface RolloverItem {
  readonly kind: "rollover";
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly length: number;
  /** Direction of the switch wire; 90 = vertical (for lanes running up and down). */
  readonly angleDeg: number;
  readonly label?: string;
  readonly group?: string;
}

export interface SpinnerItem {
  readonly kind: "spinner";
  readonly id: string;
  readonly a: DocPoint;
  readonly b: DocPoint;
}

/** Outlane saver: fires a ball crossing its switch straight back up while armed. */
export interface KickbackItem {
  readonly kind: "kickback";
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly launchSpeed: number;
  readonly armedAtStart: boolean;
}

export interface FlipperItem {
  readonly kind: "flipper";
  readonly id: string;
  /** Which button drives it. */
  readonly side: "left" | "right";
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly baseRadius: number;
  readonly tipRadius: number;
  readonly restDeg: number;
  readonly upDeg: number;
}

/** A railed ramp riding above the playfield, from its mouth (first point) to its exit. */
export interface RampItem {
  readonly kind: "ramp";
  readonly id: string;
  readonly points: readonly DocPoint[];
  readonly width: number;
  /** Gravity multiplier on the ramp: higher = steeper, needs a harder shot. */
  readonly steepness: number;
}

export type DocItem =
  | WallItem
  | ArcItem
  | PostItem
  | BumperItem
  | SlingshotItem
  | StandupItem
  | DropBankItem
  | RolloverItem
  | SpinnerItem
  | KickbackItem
  | FlipperItem
  | RampItem;

export type ItemKind = DocItem["kind"];

export interface PlungerDoc {
  /** Centre of the shooter lane. */
  readonly x: number;
  readonly width: number;
  /** Height of the ledge the ball rests on. */
  readonly ledgeY: number;
  /** How far the plunger pulls back. */
  readonly travel: number;
}

export interface RulesDoc {
  /** Lane groups, by the `group` name rollovers use. */
  readonly groups: readonly { readonly id: string; readonly laneChange: boolean }[];
  readonly skillShotGroup?: string;
  /** Rollover the ball crosses leaving the shooter lane (starts ball save, skill shot). */
  readonly shooterExit?: string;
  readonly kickbackArmedBy: readonly { readonly bankId: string; readonly kickbackId: string }[];
  readonly multiball?: { readonly rampId: string; readonly rampsToStart: number; readonly extraBalls: number };
}

export interface TableDoc {
  readonly format: typeof TABLE_FORMAT;
  readonly version: typeof TABLE_VERSION;
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly plunger: PlungerDoc;
  readonly items: readonly DocItem[];
  readonly rules: RulesDoc;
}
